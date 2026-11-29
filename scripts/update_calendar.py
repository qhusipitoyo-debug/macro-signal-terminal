#!/usr/bin/env python3
import json, os, datetime, urllib.request

FF_URL = "https://nfs.faireconomy.media/ff_calendar_thisweek.json"
OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'calendar.json')

IMPACT_MAP = {'Low': 1, 'Medium': 2, 'High': 3, 'Holiday': 1}

def fetch_ff():
    req = urllib.request.Request(FF_URL, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode('utf-8'))

def normalize(ev):
    impact = IMPACT_MAP.get(ev.get('impact','Low'), 1)
    # FF date is like 2026-11-29T05:15:00-05:00
    date = ev.get('date','')
    return {
        'Date': date,
        'Event': ev.get('title',''),
        'Country': ev.get('country',''),
        'Importance': impact,
        'Forecast': ev.get('forecast','') or '',
        'Previous': ev.get('previous','') or '',
        'Actual': ev.get('actual','') or '',
    }

def main():
    try:
        ff = fetch_ff()
    except Exception as e:
        print('fetch failed', e)
        return
    fresh = [normalize(e) for e in ff if e.get('title')]
    # load existing, keep historical events with Actual that are older than fresh range
    existing = []
    if os.path.exists(OUT):
        try:
            existing = json.load(open(OUT))
        except Exception:
            existing = []
    fresh_dates = {x['Date'] for x in fresh}
    # keep old events with Actual not in fresh set
    kept = [e for e in existing if e.get('Actual') and e.get('Date') not in fresh_dates]
    merged = kept + fresh
    # dedupe by Date+Event+Country
    seen=set(); out=[]
    for e in sorted(merged, key=lambda x: x.get('Date','')):
        k=(e.get('Date'),e.get('Event'),e.get('Country'))
        if k in seen: continue
        seen.add(k); out.append(e)
    with open(OUT,'w') as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f'wrote {len(out)} events ({len(fresh)} fresh)')

if __name__=='__main__':
    main()
