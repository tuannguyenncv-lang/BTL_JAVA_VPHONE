export interface ExcelFieldDef<T> {
  key: string;
  label: string;
  defaultSelected?: boolean;
  type?: 'string' | 'number' | 'currency';
  width?: number;
  getValue: (item: T, index: number) => string | number | null | undefined;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeCsvCell(val: string): string {
  if (/[",\n\r]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function exportToExcelXml<T>(options: {
  title: string;
  sheetName?: string;
  fileName: string;
  data: T[];
  fields: ExcelFieldDef<T>[];
}): void {
  const { title, sheetName = 'DuLieu', fileName, data, fields } = options;
  const safeSheet = sheetName.replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Sheet1';
  const nowStr = new Date().toLocaleString('vi-VN');

  const colDefs = fields
    .map((f) => `<Column ss:AutoFitWidth="0" ss:Width="${f.width || 135}"/>`)
    .join('');

  const headerCells = fields
    .map(
      (f) =>
        `<Cell ss:StyleID="sHeader"><Data ss:Type="String">${escapeXml(
          f.label
        )}</Data></Cell>`
    )
    .join('');

  const dataRows = data
    .map((item, rowIdx) => {
      const cells = fields
        .map((f) => {
          const raw = f.getValue(item, rowIdx);
          if (raw === null || raw === undefined || raw === '') {
            return `<Cell ss:StyleID="sText"><Data ss:Type="String"></Data></Cell>`;
          }
          if ((f.type === 'number' || f.type === 'currency') && typeof raw === 'number' && !isNaN(raw)) {
            const style = f.type === 'currency' ? 'sCurrency' : 'sNumber';
            return `<Cell ss:StyleID="${style}"><Data ss:Type="Number">${raw}</Data></Cell>`;
          }
          return `<Cell ss:StyleID="sText"><Data ss:Type="String">${escapeXml(
            String(raw)
          )}</Data></Cell>`;
        })
        .join('');
      return `<Row ss:Height="22">${cells}</Row>`;
    })
    .join('\n');

  const mergeAcross = Math.max(0, fields.length - 1);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Font ss:FontName="Arial" ss:Size="10" ss:Color="#1A1A18"/>
  </Style>
  <Style ss:ID="sTitle">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Arial" ss:Size="13" ss:Bold="1" ss:Color="#9E1B1E"/>
  </Style>
  <Style ss:ID="sSub">
   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>
   <Font ss:FontName="Arial" ss:Size="9" ss:Italic="1" ss:Color="#666560"/>
  </Style>
  <Style ss:ID="sHeader">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#7A1215"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#7A1215"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#7A1215"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#7A1215"/>
   </Borders>
   <Font ss:FontName="Arial" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#9E1B1E" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="sText">
   <Alignment ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
   </Borders>
  </Style>
  <Style ss:ID="sNumber">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
   </Borders>
   <NumberFormat ss:Format="#,##0"/>
  </Style>
  <Style ss:ID="sCurrency">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E5E2DC"/>
   </Borders>
   <Font ss:FontName="Arial" ss:Size="10" ss:Bold="1" ss:Color="#1A1A18"/>
   <NumberFormat ss:Format="#,##0 &quot;₫&quot;"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="${escapeXml(safeSheet)}">
  <Table>
   ${colDefs}
   <Row ss:Height="26">
    <Cell ss:MergeAcross="${mergeAcross}" ss:StyleID="sTitle"><Data ss:Type="String">${escapeXml(
      title.toUpperCase()
    )}</Data></Cell>
   </Row>
   <Row ss:Height="18">
    <Cell ss:MergeAcross="${mergeAcross}" ss:StyleID="sSub"><Data ss:Type="String">Ngày kết xuất: ${escapeXml(
      nowStr
    )} · Tổng số bản ghi: ${data.length}</Data></Cell>
   </Row>
   <Row ss:Height="8"/>
   <Row ss:Height="28">${headerCells}</Row>
   ${dataRows}
  </Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob(['\uFEFF' + xml], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const cleanName = fileName.replace(/\.xls$/i, '').trim() || 'Bao_Cao_VPhone';
  link.href = url;
  link.download = `${cleanName}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToCsv<T>(options: {
  fileName: string;
  data: T[];
  fields: ExcelFieldDef<T>[];
}): void {
  const { fileName, data, fields } = options;
  const header = fields.map((f) => escapeCsvCell(f.label)).join(',');
  const rows = data.map((item, idx) =>
    fields
      .map((f) => {
        const val = f.getValue(item, idx);
        return escapeCsvCell(val === null || val === undefined ? '' : String(val));
      })
      .join(',')
  );
  const csv = [header, ...rows].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const cleanName = fileName.replace(/\.(csv|xls)$/i, '').trim() || 'Bao_Cao_VPhone';
  link.href = url;
  link.download = `${cleanName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

