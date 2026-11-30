#!/usr/bin/env python3
import argparse, json, os, sys
from dotenv import load_dotenv
from agent.data import latest_snapshot
from agent.sentiment import fetch_fear_greed
from agent.agent import analyze
from agent.risk import validate_signal

def print_rule(sig):
    print('\n' + '='*60)
    print(f"[RULE] {sig['symbol']}  price={sig['price']}  change24h={sig['change_pct_24h']}%")
    print(f"Bias: {sig['bias']}  Confidence: {sig['confidence']}%  Composite: {sig['composite']}")
    if sig['bias'] != 'WAIT':
        print(f"Entry: {sig['entry']}  SL: {sig['sl']}  TP1: {sig['tp1']}  TP2: {sig['tp2']}  RR: {sig['rrr']}")
    print(f"Risk check: {'OK' if sig['risk_ok'] else 'ISSUES: '+', '.join(sig['risk_issues'])}")
    for r in sig['reasoning']:
        print(' -', r)

def print_macro(res):
    print('\n' + '#'*60)
    print(f"[MACROINTEL] FNG={res.get('fngScore')} regime={res.get('riskRegime',{}).get('crypto')}")
    for k,s in (res.get('signals') or {}).items():
        if not s:
            continue
        print('-'*60)
        print(f"{s['asset']} {s['status']} dir={s['direction']} conv={s['conviction']} comp={s['composite']} htf={s['htfScore']} {s['htfTrend']}")
        lv=s.get('levels') or {}
        if lv:
            print(f"Entry: {lv.get('entry')}  SL: {lv.get('sl')}  TP1: {lv.get('tp1')}  TP2: {lv.get('tp2')}  RR: {lv.get('rrr')}")
            exp=s.get('expiry') or {}
            print(f"TTL: {exp.get('expiresAtFormatted')}")
            oc=s.get('outcome') or {}
            if oc.get('status'):
                print(f"Outcome: {oc.get('status')}  HitLevel: {oc.get('hitLevel')}  Note: {oc.get('note')}")
        if s.get('filter'):
            print('Filter:', s['filter'])

def main():
    load_dotenv()
    p = argparse.ArgumentParser(description='Market analysis agent (rule-based + MacroIntel engine)')
    p.add_argument('--symbols', nargs='+', default=['BTC-USD', 'ETH-USD'])
    p.add_argument('--engine', choices=['rule','macrointel','both'], default='both')
    p.add_argument('--out', default='logs/latest_signals.json')
    args = p.parse_args()

    fng = fetch_fear_greed()
    print(f"Fear & Greed: {fng['score']} ({fng['classification']}) source={fng['source']}")

    snapshots=[]
    for sym in args.symbols:
        try:
            snapshots.append(latest_snapshot(sym))
        except Exception as e:
            print(f"[ERROR] fetch {sym}: {e}", file=sys.stderr)

    rule_results=[]; macro_result=None
    if args.engine in ('rule','both'):
        for snap in snapshots:
            try:
                sig = analyze(snap, fng)
                ok, issues = validate_signal(sig)
                sig['risk_ok']=ok; sig['risk_issues']=issues
                rule_results.append(sig)
                print_rule(sig)
            except Exception as e:
                print(f"[ERROR] rule {snap.get('symbol')}: {e}", file=sys.stderr)

    if args.engine in ('macrointel','both'):
        try:
            from agent.macrointel import run_macrointel
            macro_result = run_macrointel(snapshots, fng)
            print_macro(macro_result)
        except Exception as e:
            print(f"[ERROR] macrointel: {e}", file=sys.stderr)

    os.makedirs(os.path.dirname(args.out) or '.', exist_ok=True)
    with open(args.out,'w') as f:
        json.dump({'fear_greed':fng,'rule':rule_results,'macrointel':macro_result}, f, indent=2)
    print(f"\nSaved: {args.out}")

if __name__ == '__main__':
    main()
