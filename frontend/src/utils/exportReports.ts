import type { ObjectPlacement, PackableObject, UnpackedObject } from '../types';

export interface ReportData {
  containerName: string;
  length: number;
  width: number;
  height: number;
  maxWeight: number;
  algorithm: string;
  spaceUtilization: number;
  weightUtilization: number;
  packedCount: number;
  unpackedCount: number;
  executionTimeMs: number;
  placements: ObjectPlacement[];
  unpacked: UnpackedObject[];
  objects: PackableObject[];
  snapshotDataUrl?: string | null;
}

function escapeCsv(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function sanitizeFilename(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'cubix-report'
  );
}

/**
 * Downloads an Excel-compatible UTF-8 BOM CSV report with summary metrics,
 * packed 3D placements, and unpacked items.
 */
export function downloadExcelReport(data: ReportData): void {
  const objNameMap = new Map(data.objects.map((o) => [o.id, o.name]));
  const rows: string[] = [];

  rows.push('CUBIX - 3D STORAGE OPTIMIZATION REPORT');
  rows.push(`Generated At,${escapeCsv(new Date().toISOString())}`);
  rows.push('');
  rows.push('CONTAINER & SUMMARY');
  rows.push(`Container Name,${escapeCsv(data.containerName)}`);
  rows.push(`Dimensions (cm),${escapeCsv(`${data.length} x ${data.width} x ${data.height}`)}`);
  rows.push(`Max Weight (kg),${data.maxWeight}`);
  rows.push(`Algorithm,${escapeCsv(data.algorithm.toUpperCase())}`);
  rows.push(`Space Utilization (%),${data.spaceUtilization.toFixed(2)}`);
  rows.push(`Weight Utilization (%),${data.weightUtilization.toFixed(2)}`);
  rows.push(`Packed Objects,${data.packedCount}`);
  rows.push(`Unpacked Objects,${data.unpackedCount}`);
  rows.push(`Execution Time (ms),${data.executionTimeMs.toFixed(2)}`);
  rows.push('');

  rows.push('PACKED PLACEMENTS');
  rows.push('Step,Object,Instance,X (cm),Y (cm),Z (cm),Dim X (cm),Dim Y (cm),Dim Z (cm),Rotation');
  data.placements.forEach((p, idx) => {
    const name = objNameMap.get(p.object_id) ?? p.object_id;
    rows.push(
      [
        idx + 1,
        escapeCsv(name),
        p.instance_index + 1,
        p.x,
        p.y,
        p.z,
        p.dim_x,
        p.dim_y,
        p.dim_z,
        escapeCsv(p.rotation),
      ].join(',')
    );
  });

  if (data.unpacked.length > 0) {
    rows.push('');
    rows.push('UNPACKED OBJECTS');
    rows.push('Object,Instance,Reason');
    data.unpacked.forEach((u) => {
      const name = objNameMap.get(u.object_id) ?? u.object_id;
      rows.push([escapeCsv(name), u.instance_index + 1, escapeCsv(u.reason)].join(','));
    });
  }

  // UTF-8 BOM ensures Microsoft Excel opens the CSV cleanly with proper encoding
  const csvContent = '\uFEFF' + rows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(data.containerName)}-${data.algorithm}-report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Opens a clean print-ready A4 report window where the user can Save as PDF.
 */
export function downloadPdfReport(data: ReportData): void {
  const objNameMap = new Map(data.objects.map((o) => [o.id, o.name]));
  const win = window.open('', '_blank', 'width=960,height=720');
  if (!win) return;

  const placementRowsHtml = data.placements
    .map((p, idx) => {
      const name = objNameMap.get(p.object_id) ?? p.object_id.slice(0, 8);
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${name}</td>
          <td>#${p.instance_index + 1}</td>
          <td>(${p.x}, ${p.y}, ${p.z})</td>
          <td>${p.dim_x} × ${p.dim_y} × ${p.dim_z}</td>
          <td>${p.rotation}</td>
        </tr>`;
    })
    .join('');

  const unpackedHtml =
    data.unpacked.length === 0
      ? ''
      : `
      <h2>Unpacked Objects (${data.unpacked.length})</h2>
      <table>
        <thead>
          <tr><th>Object</th><th>Instance</th><th>Reason</th></tr>
        </thead>
        <tbody>
          ${data.unpacked
            .map((u) => {
              const name = objNameMap.get(u.object_id) ?? u.object_id.slice(0, 8);
              return `<tr><td>${name}</td><td>#${u.instance_index + 1}</td><td>${u.reason}</td></tr>`;
            })
            .join('')}
        </tbody>
      </table>`;

  const snapshotHtml = data.snapshotDataUrl
    ? `
      <h2>3D Container Visualization</h2>
      <div class="snapshot-wrap">
        <img src="${data.snapshotDataUrl}" alt="3D Container View" />
      </div>`
    : '';

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Cubix Optimization Report – ${data.containerName}</title>
    <style>
      @page { size: A4; margin: 14mm; }
      body { font-family: Inter, Arial, sans-serif; color: #263640; margin: 0; padding: 24px; background: #fff; }
      .header { border-bottom: 2px solid #334B5E; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
      .header h1 { margin: 0; font-size: 18px; color: #263640; }
      .header p { margin: 4px 0 0; font-size: 12px; color: #718087; }
      .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px; }
      .kpi { border: 1px solid #E5E7E2; background: #F8F7F2; border-radius: 6px; padding: 10px 12px; }
      .kpi-label { font-size: 11px; color: #718087; }
      .kpi-val { font-size: 16px; font-weight: 600; margin-top: 4px; color: #263640; }
      .snapshot-wrap { border: 1px solid #E5E7E2; border-radius: 6px; background: #F8F7F2; padding: 10px; text-align: center; margin-bottom: 18px; }
      .snapshot-wrap img { max-width: 100%; max-height: 290px; object-fit: contain; border-radius: 4px; }
      h2 { font-size: 14px; margin: 18px 0 8px; color: #334B5E; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 16px; }
      th, td { border: 1px solid #E5E7E2; padding: 6px 8px; text-align: left; }
      th { background: #DDEBE2; color: #263640; font-weight: 600; }
      tr:nth-child(even) td { background: #F8F7F2; }
    </style>
  </head>
  <body>
    <div class="header">
      <div>
        <h1>CUBIX – 3D Storage Optimization Report</h1>
        <p>Container: ${data.containerName} (${data.length} × ${data.width} × ${data.height} cm, Max ${data.maxWeight} kg)</p>
      </div>
      <p>Generated: ${new Date().toLocaleString()}</p>
    </div>

    <div class="grid">
      <div class="kpi"><div class="kpi-label">Algorithm</div><div class="kpi-val">${data.algorithm.toUpperCase()}</div></div>
      <div class="kpi"><div class="kpi-label">Space Utilization</div><div class="kpi-val">${data.spaceUtilization.toFixed(2)}%</div></div>
      <div class="kpi"><div class="kpi-label">Weight Utilization</div><div class="kpi-val">${data.weightUtilization.toFixed(2)}%</div></div>
      <div class="kpi"><div class="kpi-label">Packed Objects</div><div class="kpi-val">${data.packedCount}</div></div>
      <div class="kpi"><div class="kpi-label">Unpacked Objects</div><div class="kpi-val">${data.unpackedCount}</div></div>
      <div class="kpi"><div class="kpi-label">Execution Time</div><div class="kpi-val">${data.executionTimeMs.toFixed(2)} ms</div></div>
    </div>

    ${snapshotHtml}

    <h2>Packed Cargo Placements (${data.placements.length})</h2>
    <table>
      <thead>
        <tr>
          <th>Step</th>
          <th>Object</th>
          <th>Instance</th>
          <th>Position (X, Y, Z) cm</th>
          <th>Dimensions (cm)</th>
          <th>Rotation</th>
        </tr>
      </thead>
      <tbody>
        ${placementRowsHtml || '<tr><td colspan="6">No packed objects</td></tr>'}
      </tbody>
    </table>

    ${unpackedHtml}
  </body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
}
