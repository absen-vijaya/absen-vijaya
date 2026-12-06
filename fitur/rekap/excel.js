// FITUR REKAP · Unduh Excel rekap mingguan (warna ikut). File .xlsx dibuat langsung di browser, tanpa alat dari internet.
// Disalin apa adanya dari aplikasi lama (JS_Mingguan).
import { toast, dlg, pad, dow } from '../../js/ui.js';
import { tp, BLNP, HARI3 } from './bersama.js';
import { merah } from '../../js/hb.js';
var CRCT=null;
function crc32(b){
  if(!CRCT){CRCT=[];for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRCT[n]=c>>>0}}
  var c2=0xFFFFFFFF;for(var i=0;i<b.length;i++)c2=CRCT[(c2^b[i])&255]^(c2>>>8);return (c2^0xFFFFFFFF)>>>0;
}
function zipSimpan(files){ /* files: [{n:'a/b.xml', t:'isi teks'}] -> Uint8Array (zip tanpa kompresi) */
  var enc=new TextEncoder(),parts=[],cd=[],off=0;
  function u16(v){return [v&255,(v>>>8)&255]}
  function u32(v){return [v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255]}
  files.forEach(function(f){
    var nm=enc.encode(f.n),data=enc.encode(f.t),crc=crc32(data);
    var lh=[].concat(u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(nm.length),u16(0));
    parts.push(new Uint8Array(lh),nm,data);
    cd.push({nm:nm,crc:crc,len:data.length,off:off});
    off+=lh.length+nm.length+data.length;
  });
  var cdStart=off,cdBytes=[];
  cd.forEach(function(e){
    var h=[].concat(u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0x21),u32(e.crc),u32(e.len),u32(e.len),u16(e.nm.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(e.off));
    parts.push(new Uint8Array(h),e.nm);off+=h.length+e.nm.length;
  });
  var end=[].concat(u32(0x06054b50),u16(0),u16(0),u16(cd.length),u16(cd.length),u32(off-cdStart),u32(cdStart),u16(0));
  parts.push(new Uint8Array(end));
  var tot=0;parts.forEach(function(p){tot+=p.length});
  var out=new Uint8Array(tot),pos=0;parts.forEach(function(p){out.set(p,pos);pos+=p.length});return out;
}
function xe(s){return String(s==null?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function xcol(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
/* model: {nama, kolom:[lebar], beku:{x,y}, baris:[{h, sel:[{v,num,b,sz,warna,isi,garis:{w,c},ha,wrap}]}], gabung:['B12:H12']} */
function xlsxBuat(M){
  var fonts=[],fills=[],borders=[],xfs=[],fk={},lk={},bk={},xk={};
  function reg(arr,map,key,xml){if(map[key]===undefined){map[key]=arr.length;arr.push(xml)}return map[key]}
  reg(fonts,fk,'d','<font><sz val="11"/><name val="Calibri"/></font>');
  reg(fills,lk,'n','<fill><patternFill patternType="none"/></fill>');reg(fills,lk,'g','<fill><patternFill patternType="gray125"/></fill>');
  reg(borders,bk,'n','<border><left/><right/><top/><bottom/><diagonal/></border>');
  reg(xfs,xk,'d','<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
  function sid(c){
    var f=reg(fonts,fk,[c.b,c.sz,c.warna].join('|'),'<font>'+(c.b?'<b/>':'')+'<sz val="'+(c.sz||11)+'"/>'+(c.warna?'<color rgb="'+c.warna+'"/>':'')+'<name val="Calibri"/></font>');
    var l=c.isi?reg(fills,lk,c.isi,'<fill><patternFill patternType="solid"><fgColor rgb="'+c.isi+'"/><bgColor indexed="64"/></patternFill></fill>'):0;
    var b=0;if(c.garis){var e='<'+'%s style="'+c.garis.w+'"><color rgb="'+c.garis.c+'"/></%s>';var g=function(n){return e.replace(/%s/g,n)};b=reg(borders,bk,c.garis.w+c.garis.c,'<border>'+g('left')+g('right')+g('top')+g('bottom')+'<diagonal/></border>')}
    return reg(xfs,xk,[f,l,b,c.ha,c.va,c.wrap].join('|'),'<xf numFmtId="0" fontId="'+f+'" fillId="'+l+'" borderId="'+b+'" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="'+(c.ha||'general')+'" vertical="'+(c.va||'center')+'"'+(c.wrap?' wrapText="1"':'')+'/></xf>');
  }
  var rowsXml='',maxC=0;
  M.baris.forEach(function(r,ri){
    var cx='';
    r.sel.forEach(function(c,ci){
      if(c===null||c===undefined)return;
      if(ci+1>maxC)maxC=ci+1;
      var ref=xcol(ci)+(ri+1),s=sid(c);
      if(c.num!==undefined)cx+='<c r="'+ref+'" s="'+s+'"><v>'+(+c.num)+'</v></c>';
      else cx+='<c r="'+ref+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+xe(c.v)+'</t></is></c>';
    });
    rowsXml+='<row r="'+(ri+1)+'"'+(r.h?' ht="'+r.h+'" customHeight="1"':'')+'>'+cx+'</row>';
  });
  var ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var pane=M.beku?'<pane xSplit="'+M.beku.x+'" ySplit="'+M.beku.y+'" topLeftCell="'+xcol(M.beku.x)+(M.beku.y+1)+'" activePane="bottomRight" state="frozen"/>':'';
  var sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="'+ns+'" xmlns:r="'+rel+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="1">'+pane+'</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>'+
    '<cols>'+M.kolom.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'}).join('')+'</cols><sheetData>'+rowsXml+'</sheetData>'+
    (M.gabung&&M.gabung.length?'<mergeCells count="'+M.gabung.length+'">'+M.gabung.map(function(g){return '<mergeCell ref="'+g+'"/>'}).join('')+'</mergeCells>':'')+
    '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
  var styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="'+ns+'"><fonts count="'+fonts.length+'">'+fonts.join('')+'</fonts><fills count="'+fills.length+'">'+fills.join('')+'</fills><borders count="'+borders.length+'">'+borders.join('')+'</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="'+xfs.length+'">'+xfs.join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var files=[
   {n:'[Content_Types].xml',t:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
   {n:'_rels/.rels',t:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
   {n:'xl/workbook.xml',t:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="'+xe(M.nama)+'" sheetId="1" r:id="rId1"/></sheets></workbook>'},
   {n:'xl/_rels/workbook.xml.rels',t:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>'},
   {n:'xl/styles.xml',t:styles},
   {n:'xl/worksheets/sheet1.xml',t:sheet}
  ];
  return new Blob([zipSimpan(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function modelExcel(D,LBL){
  var G={w:'thin',c:'FFBBBBBB'},BIRU={w:'medium',c:'FF1F5FBF'},MERAH={w:'thin',c:'FFC62828'};
  var baris=[],gabung=[];
  baris.push({h:26,sel:[{v:'ABSEN VIJAYA - REKAP MINGGUAN',b:1,sz:16}]});
  baris.push({h:20,sel:[{v:(LBL+'   (GAJIAN KAMIS '+tp(D.akhir).d+' '+BLNP[tp(D.akhir).m-1]+')').toUpperCase(),b:1,sz:12}]});
  baris.push({sel:[]});
  var kepala=function(v,merahIni){return {v:v,b:1,sz:11,warna:merahIni?'FF191C1E':'FFFFFFFF',isi:merahIni?'FFFCDDE1':'FF1F2A44',ha:'center',wrap:1,garis:{w:'thin',c:'FF000000'}}};
  var adaMerah=D.hari.some(function(d){return !!merah(d)});
  var headSel=[kepala('NAMA')].concat(D.hari.map(function(d){
    var m=merah(d),v=HARI3[dow(d)].toUpperCase()+' '+pad(tp(d).d)+'/'+pad(tp(d).m);
    if(m)v+='\n'+(m.j==='CB'?'CUTI BERSAMA':m.s.toUpperCase());
    return kepala(v,!!m);
  })).concat(['MASUK','TERLAMBAT','LIBUR','TIDAK MASUK'].map(function(t){return kepala(t)}));
  baris.push({h:adaMerah?44:30,sel:headSel});
  D.baris.forEach(function(r){
    var sel=[{v:r.n.toUpperCase(),b:1,sz:12,garis:G}];
    r.sel.forEach(function(c){
      var x={ha:'center',wrap:1,sz:11,garis:G};
      if(c.t==='masuk'||c.t==='telat'){
        x.v=(c.t==='telat'?'TERLAMBAT\n':'')+c.jam+(c.kor?'\nKOREKSI':'')+(c.maaf?'\nDIMAAFKAN':'');
        if(c.t==='telat'){x.isi='FFF5C518';x.warna='FF2B2100';x.b=1}
        if(c.kor)x.garis=BIRU;
      }else if(c.t==='libur'){x.v='LIBUR';x.isi='FFC62828';x.warna='FFFFFFFF';x.b=1}
      else if(c.t==='tidak'){x.v='TIDAK MASUK';x.isi='FF3A3F4F';x.warna='FFFFB4AB';x.b=1;x.sz=10;x.garis=MERAH}
      else if(c.t==='belum'){x.v='BELUM';x.warna='FF888888';x.sz=10}
      else if(c.t==='tutup'){x.v='TUTUP';x.warna='FF888888';x.sz=10}
      else x.v='';
      sel.push(x);
    });
    [r.masuk,r.telat,r.libur,r.tidak].forEach(function(v){sel.push({num:v,b:1,sz:12,ha:'center',garis:G})});
    baris.push({h:38,sel:sel});
  });
  baris.push({sel:[]});
  baris.push({sel:[{v:'KETERANGAN',b:1}]});
  [['07:58','MASUK TEPAT WAKTU (jam masuk saja)',null,'FF000000',null],['TERLAMBAT','Masuk setelah jam masuk','FFF5C518','FF2B2100',null],['LIBUR','Libur terjadwal','FFC62828','FFFFFFFF',null],['TIDAK MASUK','Tidak ada catatan absen','FF3A3F4F','FFFFB4AB',MERAH],['KOREKSI','Diisi admin (bukan dari absen staff)',null,'FF1F5FBF',BIRU],['TANGGAL MERAH','Libur nasional atau cuti bersama (kepala kolom berwarna merah muda)','FFFCDDE1','FF191C1E',null]].forEach(function(l){
    baris.push({sel:[{v:l[0],b:1,warna:l[3],isi:l[2]||undefined,ha:'center',garis:l[4]||undefined},{v:l[1]}]});
    gabung.push('B'+baris.length+':H'+baris.length);
  });
  return {nama:'Absen Mingguan',kolom:[16,14,14,14,14,14,14,14,11,13,11,14],beku:{x:1,y:4},baris:baris,gabung:gabung};
}
export function unduhExcel(D,LBL){
  try{
    var blob=xlsxBuat(modelExcel(D,LBL)),nm='Absen_Mingguan_'+D.mulai+'_sd_'+D.akhir+'.xlsx';
    if(window.navigator&&navigator.msSaveBlob){navigator.msSaveBlob(blob,nm)}
    else{
      var a=document.createElement('a'),url=URL.createObjectURL(blob);
      a.href=url;a.download=nm;document.body.appendChild(a);a.click();
      setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(url)},4000);
    }
    toast('Excel siap\nFile '+nm+' diunduh.');
  }catch(e){
    dlg({kind:'err',title:'Excel belum bisa dibuat',text:'Terjadi gangguan saat membuat file. Coba lagi, dan kabari saya bila terus gagal.',btns:[{t:'Tutup',primary:true}]});
  }
}

