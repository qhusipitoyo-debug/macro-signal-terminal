def validate_signal(sig, max_risk_pct=0.02, min_rr=1.5):
    issues = []
    if sig['bias'] not in ('BUY', 'SELL', 'WAIT'):
        issues.append('invalid bias')
    if sig['bias'] == 'WAIT':
        return True, issues
    entry, sl, tp = sig['entry'], sig['sl'], sig['tp1']
    if entry <= 0 or sl <= 0 or tp <= 0:
        issues.append('non-positive levels')
    risk = abs(entry - sl)
    reward = abs(tp - entry)
    if risk == 0:
        issues.append('zero risk')
    else:
        rr = reward / risk
        if rr < min_rr:
            issues.append(f'RR {rr:.2f} < {min_rr}')
    return len(issues) == 0, issues
