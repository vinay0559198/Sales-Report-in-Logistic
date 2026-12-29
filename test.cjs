// Run against the exact scripts and default data shipped in the combined dashboard.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(__dirname+'/'+file,'utf8');
const data = html => JSON.parse(html.split('<script type="application/json" id="data">')[1].split('</script>')[0]);
const html = read('dashboard.html');
const review = data(html);
const start = html.indexOf('const monthlySales =');
const end = html.indexOf("const view=document.getElementById('forecastView')",start);
const d = vm.runInNewContext(html.slice(start,end)+'\nmonthlySales', {
  document: { getElementById: id => ({textContent: JSON.stringify(review)}) }
});
assert.equal(d.cats.length, 74);
const calculations = html.slice(html.indexOf('// Calendar-month model.'),html.indexOf('function parseCSV'));
const context = {d, assert, console};
assert.equal(review.rows.length, 96478);
assert.equal(new Set(review.rows.map(row=>row[7])).size,96478);
assert.equal(review.rows.flatMap(row=>row[6]).reduce((n,line)=>n+line[2],0),1322149811);
const workflow = JSON.parse(read('Sales Agent.json'));
const route = workflow.nodes.find(n=>n.type==='n8n-nodes-base.webhook').parameters.path;
assert.equal(html.split('/webhook/'+route).length-1,2);
vm.runInNewContext(calculations+'\n'+`
const cur={category:'Health & beauty',period:'',horizon:3};
let totals=0,forecasts=0,skips=0;
for (const g of d.cats){
 const hist=scopeReport(d,g.name,3);
 const direct=Object.values(g.sales).reduce((n,v)=>n+v,0);
 assert.equal(hist.total,direct);totals+=hist.total;
 for (const phrase of ['show me only '+g.name+' sales','give me a sales report of '+g.name,'forecast sales for '+g.name+' for 6 months']){
  const s=interpret(phrase,d,cur);
  assert.equal(s.category,g.name,phrase);
 }
 for(let h=1;h<=12;h++){
  const p=scopeReport(d,g.name,h);
  if(p.fc.error){skips++;continue}
  forecasts++;
  assert.equal(p.fc.future.length,h);
  assert(p.fc.future.every((point,i)=>Number.isSafeInteger(point.v)&&point.v>=0&&point.m===addMonth('2018-08',i+1)));
  assert.equal(p.fc.fitEnd,'2018-07');
  assert.equal(p.fc.total,p.fc.future.reduce((sum,q)=>sum+q.v,0));
  assert.equal(Math.round(Math.min(...p.fc.candidates.map(c=>c.mae))),p.fc.mae);
 }
}
assert.equal(totals,1322149811);
for(const q of ['Summarize these sales','Show my actual sales','Report on Health & Beauty','Which month had the highest sales?','please give me a future report','Give me a forecast for the same category','Now give me a future report for that','Forecast the next 3 months','What will be the sales for the next six months?','Can you share the future sales report?'.replace('share','show')]){
 const actual=interpret(q,d,cur);
 assert.equal(actual.category,'Health & beauty',q);
}
for(const [h,q] of [[1,'forecast next month'],[3,'predict the next quarter'],[6,'estimate for next six months'],[12,'next year forecast']])assert.equal(interpret(q,d,cur).horizon,h);
assert.equal(interpret('all categories',d,cur).category,null);
assert.equal(interpret('Health and Beauty in November 2017',d,cur).period,'2017-11');
assert.equal(scopeReport(d,'Health & beauty',3,'2017-11').total,7827440);
for(const q of ['Give me a sales report for chocolate','Health and beauty and toys','forecast sales for 13 months','show me profit','orders and shipping','Predict sales for 2027'])assert.throws(()=>interpret(q,d,cur),q);
console.log('Passed category and arithmetic checks', d.cats.length,'categories',forecasts,'valid forecasts',skips,'sparse series suppressed',totals/100);

assert.equal(scopeReport(d,'Health & beauty',3).fc.total,35172024);
const followup=interpret('What should I do next?',d,{...cur, mode:'forecast'});
assert.equal(followup.category,cur.category);
assert.equal(followup.mode,'forecast');
`,context);
