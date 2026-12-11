import 'server-only';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { Document, Packer, Paragraph, TextRun, AlignmentType } from 'docx';
import { supabaseAdmin } from '@/lib/supabase';

const A4 = { width: 11906, height: 16838 };
function clean(v: unknown) { return String(v ?? '').trim(); }

export async function generateDocx(category:'assignment'|'lab', values:Record<string,unknown>, templateId?:string) {
  const db=supabaseAdmin();
  let template:any=null;
  if(templateId && templateId!=='default') {
    const {data,error}=await db.from('templates').select('*').eq('id',templateId).eq('category',category).eq('is_active',true).single();
    if(error||!data?.docx_path) throw new Error('Selected template not found or inactive.');
    template=data;
  } else {
    const {data}=await db.from('templates').select('*').eq('category',category).eq('is_default',true).eq('is_active',true).maybeSingle();
    template=data;
  }
  const {data:settings}=await db.from('app_settings').select('university_name').eq('id',1).single();
  const data:Record<string,string>={university_name:settings?.university_name||'North Western University, Khulna'};
  for(const [k,v] of Object.entries(values)) data[k]=clean(v);
  data.document_title=category==='lab'?'LABORATORY REPORT':'ASSIGNMENT';
  data.topic=data.assignment_topic||data.experiment_name||'';
  if(template?.docx_path) {
    const {data:file,error}=await db.storage.from(process.env.SUPABASE_TEMPLATE_BUCKET||'smar-print-templates').download(template.docx_path);
    if(error||!file) throw new Error('Could not read the uploaded Word template.');
    const zip=new PizZip(await file.arrayBuffer());
    const doc=new Docxtemplater(zip,{paragraphLoop:true,linebreaks:true,delimiters:{start:'{{',end:'}}'}});
    const mapping=(template.field_config||{}) as Record<string,string>;
    const mapped:Record<string,string>={...data};
    for(const [placeholder,formField] of Object.entries(mapping)) mapped[placeholder]=clean(values[formField]??data[formField]??'');
    doc.render(mapped);
    const output=doc.getZip();
    const xml=output.file('word/document.xml')?.asText();
    if(xml){
      const a4='<w:pgSz w:w="11906" w:h="16838" w:orient="portrait"/>';
      const fixed=xml.match(/<w:pgSz[^>]*\/>/)?xml.replace(/<w:pgSz[^>]*\/>/,a4):xml.replace('</w:sectPr>',`${a4}<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>`);
      output.file('word/document.xml',fixed);
    }
    return output.generate({type:'nodebuffer',compression:'DEFLATE'});
  }
  const line=(label:string,key:string)=>new Paragraph({alignment:AlignmentType.LEFT,spacing:{after:260},children:[new TextRun({text:`${label}: `,bold:true,size:24}),new TextRun({text:clean(data[key]),size:24})]});
  const doc=new Document({sections:[{properties:{page:{size:A4,margin:{top:1440,right:1440,bottom:1440,left:1440}}},children:[
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:2800},children:[new TextRun({text:data.university_name,bold:true,size:30})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:1800},children:[new TextRun({text:category==='lab'?'LABORATORY REPORT':'ASSIGNMENT',bold:true,size:34})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:400},children:[new TextRun({text:clean(data.department_name),bold:true,size:24})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:300},children:[new TextRun({text:`Course Code: ${clean(data.course_code)}`,size:22})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:1000},children:[new TextRun({text:`Course Title: ${clean(data.course_title)}`,size:22})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:1000},children:[new TextRun({text:category==='lab'?'Experiment Name':'Assignment Topic',bold:true,size:24})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:2400},children:[new TextRun({text:clean(data.topic),bold:true,size:28})]}),
    new Paragraph({children:[new TextRun({text:'Submitted By',bold:true,size:26})],spacing:{after:300}}),
    line('Name','student_name'),line('ID','student_id'),line('Section','section'),line('Semester','semester'),line('Year','year'),line('Department','student_department'),
    new Paragraph({children:[new TextRun({text:'Submitted To',bold:true,size:26})],spacing:{before:600,after:300}}),
    line('Course Teacher','course_teacher'),line('Designation','designation'),line('Department','teacher_department'),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:900},children:[new TextRun({text:`Submission Date: ${clean(data.submission_date)}`,size:22})]})
  ]}]});
  return Packer.toBuffer(doc);
}

export async function convertDocxToPdf(docx:Buffer) {
  const endpoint=process.env.GOTENBERG_URL;
  if(!endpoint) throw new Error('PDF converter is not configured. Set GOTENBERG_URL to a Gotenberg /forms/libreoffice/convert endpoint.');
  const form=new FormData();
  form.set('files',new Blob([new Uint8Array(docx)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),'document.docx');
  const response=await fetch(`${endpoint.replace(/\/$/,'')}/forms/libreoffice/convert`,{method:'POST',body:form});
  if(!response.ok) throw new Error(`DOCX to PDF conversion failed (${response.status}).`);
  return Buffer.from(await response.arrayBuffer());
}
