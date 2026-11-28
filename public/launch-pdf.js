/* Small local PDF writer: ASCII-only, built-in fonts, escaped literals, page breaks. */
(function(root){
'use strict';
function ascii(s){return String(s==null?'':s).replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e\n]/g,'?');}
function escape(s){return ascii(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)').replace(/\n/g,' ');}
function wrap(s,max){var words=ascii(s).split(/\s+/),lines=[],line='';words.forEach(function(word){while(word.length>max){if(line){lines.push(line);line='';}lines.push(word.slice(0,max));word=word.slice(max);}if(!word)return;if(line&&line.length+word.length+1>max){lines.push(line);line=word;}else line+=(line?' ':'')+word;});if(line)lines.push(line);return lines.length?lines:[''];}
function build(sections){
 var pages=[],content='',y=0;
 function txt(s,x,yy,size,font,color){content+='BT /'+font+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+yy+' Tm ('+escape(s)+') Tj ET\n';}
 function start(){content='0.98 0.96 0.93 rg 0 710 612 82 re f\n0.72 0.53 0.21 RG 2 w 45 726 m 57 726 l 57 737 l 69 737 l 69 748 l 81 748 l S\n0.80 0.65 0.34 rg 73 756 16 9 re f 79 751 4 5 re f 75 750 12 2 re f\n';txt('MEDSPA MILESTONE',100,758,10,'B','0.23 0.14 0.11');txt('Your road to opening',100,730,24,'T','0.23 0.14 0.11');y=680;}
 function finish(){var p=pages.length+1;content+='0.83 0.77 0.72 RG 0.7 w 48 49 m 564 49 l S\n';txt('Your dream. Your practice. One milestone at a time.',48,32,9,'R','0.32 0.25 0.22');txt(String(p),549,32,9,'R','0.32 0.25 0.22');pages.push(content);}
 function ensure(h){if(y-h<68){finish();start();}}
 start();
 sections.forEach(function(section){var lines=section.lines||[];ensure(70);txt(section.title,48,y,17,'T','0.23 0.14 0.11');y-=13;content+='0.66 0.70 0.58 RG 1 w 48 '+y+' m 564 '+y+' l S\n';y-=22;
 lines.forEach(function(item){var rows=wrap(item,78);if(rows.length*15+10<570)ensure(rows.length*15+10);rows.forEach(function(line){ensure(18);txt(line,51,y,10.5,'R','0.26 0.20 0.17');y-=15;});y-=9;});y-=14;});
 finish();
 var objects=[null,'<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>','<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>'];
 var ids=[];pages.forEach(function(stream){var pid=objects.length,sid=pid+1;ids.push(pid+' 0 R');objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /R 3 0 R /B 4 0 R /T 5 0 R >> >> /Contents '+sid+' 0 R >>');objects.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');});objects[2]='<< /Type /Pages /Kids ['+ids.join(' ')+'] /Count '+ids.length+' >>';
 var out='%PDF-1.4\n',offsets=[0];for(var i=1;i<objects.length;i++){offsets.push(out.length);out+=i+' 0 obj\n'+objects[i]+'\nendobj\n';}
 var xref=out.length;out+='xref\n0 '+objects.length+'\n0000000000 65535 f \n';for(var j=1;j<offsets.length;j++)out+=String(offsets[j]).padStart(10,'0')+' 00000 n \n';out+='trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return out;
}
root.MMPdf={build:build};
})(typeof window==='object'?window:this);
