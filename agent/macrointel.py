import json, subprocess, os
from pathlib import Path

_root = Path(__file__).resolve().parent.parent / 'signal-engine.js'
_local = Path(__file__).with_name('macro_signal_engine.js')
ENGINE = _root if _root.exists() else _local

NODE_SCRIPT = r'''
const fs=require('fs'), vm=require('vm');
const input=JSON.parse(fs.readFileSync(0,'utf8'));
const code=fs.readFileSync(input.enginePath,'utf8');
const sandbox={module:{exports:{}},exports:{},console,setTimeout,clearTimeout};
vm.createContext(sandbox); vm.runInContext(code,sandbox);
const Engine=sandbox.module.exports;
const now=Date.now();
const fng=input.fngScore;
const sentimentData={crypto:{score:fng,classification:input.fngClass||'Unknown'},drivers:{dxy:{z:0},yield:{zReal:0},fed:{z:0},flows:{etfChange1d:0}}};
const riskRegime=Engine.evaluateRiskRegime({indicesRates:{NAS100:0,US500:0,US10Y:0},cryptoChange:input.cryptoChange||{},sentimentData,isTraditionalMarketOpen:!!input.isTraditionalMarketOpen,capitalRotation:null});
function toBars(rows){return rows.map(r=>({k:r.k,o:r.o,h:r.h,l:r.l,c:r.c}));}
const out={};
for (const a of input.assets){
  const sig=Engine.generateCalibratedSignal({assetKey:a.assetKey,currentPrice:a.last,changePct:a.changePct,intradayBars:toBars(a.h1.slice(-120)),htfBars:toBars(a.d1.slice(-120)),macroSurprise:null,riskRegime,anthropicCatalyst:null,capitalRotation:null,sentimentData,config:{...Engine.CONFIG},now});
  const sigOut = sig?{asset:sig.assetKey,price:sig.currentPrice,changePct:sig.changePct,status:sig.signalStatus,direction:sig.signalDirection,locked:sig.isLocked,conviction:sig.convictionScore,composite:sig.compositeScore,htfScore:sig.htf.htfScore,htfTrend:sig.htf.trend,zone:sig.htf.zoneStatus,levels:sig.levels,expiry:sig.expiration,outcome:sig.outcome,outcomeStatus:sig.outcomeStatus,outcomeHitLevel:sig.outcomeHitLevel,outcomeNote:sig.outcomeNote,filter:sig.filterReason,breakdown:sig.compositeBreakdown,checklist:sig.confluenceChecklist}:null;
  out[a.assetKey]=sigOut;
}
console.log(JSON.stringify({fngScore:fng,riskRegime:{regime:riskRegime.regime,crypto:riskRegime.cryptoRegimeLabel,score:riskRegime.score,cryptoScore:riskRegime.cryptoLiveScore},signals:out}));
'''

SYMBOL_MAP = {'BTC-USD':'BTC/USD','ETH-USD':'ETH/USD','XAUUSD=X':'XAU/USD','GC=F':'XAU/USD'}

def _df_to_rows(df):
    df=df.copy()
    if hasattr(df.columns,'get_level_values'):
        try: df.columns=df.columns.get_level_values(0)
        except Exception: pass
    df=df.dropna()
    rows=[]
    for idx,r in df.iterrows():
        rows.append({'k':int(idx.timestamp()*1000),'o':float(r['Open']),'h':float(r['High']),'l':float(r['Low']),'c':float(r['Close'])})
    return rows

def run_macrointel(snapshots, fng):
    assets=[]
    crypto_change={}
    for s in snapshots:
        key=SYMBOL_MAP.get(s['symbol'])
        if not key: continue
        assets.append({'assetKey':key,'last':s['last'],'changePct':s['change_pct'],'d1':_df_to_rows(s['d1']), 'h1':_df_to_rows(s['h1'])})
        if key in ('BTC/USD','ETH/USD'): crypto_change[key]=s['change_pct']
    payload={'enginePath':str(ENGINE),'fngScore':int(fng['score']),'fngClass':fng.get('classification'),'isTraditionalMarketOpen':False,'cryptoChange':crypto_change,'assets':assets}
    p=subprocess.run(['node','-e',NODE_SCRIPT], input=json.dumps(payload), text=True, capture_output=True, timeout=180)
    if p.returncode!=0:
        raise RuntimeError(p.stderr[-1000:] or p.stdout[-1000:] or 'node failed')
    return json.loads(p.stdout)
