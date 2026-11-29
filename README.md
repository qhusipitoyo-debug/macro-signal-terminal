# MacroIntel Terminal — Quant Multi-Factor Calibrated Signal Engine

Cloning terkalibrasi dari **NewsIntelligence Terminal**, dioptimalkan secara spesifik dan eksklusif untuk 6 instrumen makro utama yang saling berkorelasi:
1. **🪙 Emas (XAU/USD)**
2. **⚡ Kripto (BTC/USD & ETH/USD)**
3. **💵 DXY (US Dollar Index)**
4. **📈 Yield (US 10-Year Treasury Yield US10Y & 10Y-2Y Spread)**
5. **💻 Index Nasdaq 100 (NAS100 / QQQ)**
6. **🏛️ Index S&P 500 (US500 / SPX)**

Semua instrumen forex non-inti telah difilter sepenuhnya agar terminal fokus 100% pada konfluensi makro, rotasi modal likuiditas global, dan sinyal terverifikasi institusi.

---

## 🌟 Fitur Utama & Model Analisis

### 1. Faktor Fundamental Makro & Mikro
- **Makro**:
  - **Suku Bunga Implied Fed**: Mengukur ekspektasi terminal rate via Fed Funds futures (Implied Rate: 4.145%, Z-score: +0.95).
  - **Kejutan Inflasi (Surprise Delta)**: Mengukur deviasi Actual vs Forecast pada rilis CPI, Core PCE, PPI, dan NFP.
  - **Yield Riil vs Nominal**: Yield nominal 10-tahun di 4.936% vs Yield riil TIPS di 2.79% (Z-score: +0.35).
- **Mikro**:
  - **Arus ETF Emas Fisik (GLD / IAU)**: Monitoring aliran modal institusional harian (+2.09% 1d) dan basis 5-hari.
  - **Spot Bitcoin ETF**: Pemantauan likuiditas serapan bersih institusi.
  - **Siklus CapEx AI**: Rasio kelipatan laba (PE ratio) dan valuasi sektor semikonduktor & cloud.

### 2. Rezim Sentimen Risk On / Risk Off
Mesin algoritma mengukur selera risiko global secara real-time dari komposit lintas aset:
- Reli ekuitas teknologi (Nasdaq +1.82%, S&P 500 +1.60%)
- Aliran dana safe-haven vs aset berimbal hasil tinggi
- Composite Fear & Greed Index
- **Klasifikasi Rezim**:
  - `RISK-ON`: Mendorong reli agresif ekuitas tech & kripto; menekan permintaan defensif emas.
  - `RISK-OFF`: Pelarian modal ke safe-haven (Emas & DXY); imbal hasil obligasi turun.
  - `ROTATION / NEUTRAL`: Konsolidasi sektoral seimbang.

### 3. Katalis IPO Anthropic & Sentimen AI Tech
Anthropic (pengembang model Claude AI, didukung investasi multi-miliar Amazon & Google) dimodelkan sebagai katalis narasi teknologi struktural:
- **Model Valuasi**: Estimasi valuasi pasar $50B - $65B+.
- **Matriks Sensitivitas Beta Aset**:
  - **NAS100 (+0.88 Beta)**: Penerima manfaat utama reli komputasi AI & kelipatan valuasi.
  - **US500 (+0.72 Beta)**: Spillover positif pada 32% kapitalisasi pasar S&P 500.
  - **Kripto (+0.60 Beta)**: Korelasi likuiditas spekulatif dan narasi komputasi terdesentralisasi.
  - **US10Y (+0.35 Beta)**: Emisi obligasi korporasi raksasa untuk infrastruktur data center menaikkan yield.
  - **DXY (+0.20 Beta)**: Arus investasi modal global masuk ke pasar ekuitas AS.
  - **Emas (-0.40 s/d -0.65 Beta)**: Rotasi modal defensif jangka pendek menuju saham bertumbuh cepat (growth stocks), menciptakan area akumulasi di Demand Zone.

### 4. Arah HTF (Higher Time Frame Market Structure)
Menggunakan konfluensi multi-timeframe D1 (Daily), H4 (4-Hour), dan H1 (1-Hour):
- **Struktur Pasar**: Bullish BOS (Break of Structure), CHoCH (Change of Character), Institutional Order Block (OB), Liquidity Sweeps.
- **Filter Ketat**: **Sinyal counter-trend secara otomatis didiskualifikasi** (`NO TRADE`) untuk mencegah trader terjebak pada fakeout atau noise jangka pendek.

---

## 🎯 Kalibrasi Sinyal: Sinyal Terkunci & Masa Expired

Untuk memenuhi kriteria **hanya memunculkan sinyal yang valid dan kuat**, mesin menerapkan quality gate matematis:

1. **Ambang Batas Conviction ($\ge 75\%$)**:
   $$\text{Conviction} = \left( w_{macro} C_{macro} + w_{risk} C_{risk} + w_{ipo} C_{ipo} + w_{htf} C_{htf} \right) + \text{SynergyBonus} + \text{LevelBonus}$$
   - Setup yang berada di bawah 75% otomatis difilter dengan label: `🛡️ Sinyal Dinonaktifkan Sementara (Menunggu Konfirmasi)`.
2. **Sinyal Terkunci (Locked Signals)**:
   - Sinyal berstatus `🔒 BUY (TERKUNCI)` atau `🔒 SELL (TERKUNCI)`.
   - Tidak ada repainting (level harga terkunci stationary).
   - **Limit Entry**: Retracement Optimal Trade Entry (OTE 38.2% - 50%).
   - **Stop Loss (SL)**: Ditempatkan di balik struktur swing/impuls asal + buffer $0.35 \times ATR(5m)$.
   - **Take Profit 1 (TP1 1.5R)**: Menutup 50% posisi dan otomatis menggeser SL ke Breakeven (BE).
   - **Take Profit 2 (TP2 3.0R)**: Target runner swing institusional.
   - **Risk-to-Reward Ratio (RRR)**: Minimal $1:2.5$ hingga $1:3.0$.
3. **Masa Expired Sinyal (Real-time TTL Countdown)**:
   - Setiap sinyal valid memiliki masa berlaku (Time-To-Live):
     - **Emas**: 180 Menit (3 Jam)
     - **Nasdaq & S&P 500**: 240 Menit (4 Jam / Sesi Aktif US)
     - **Kripto (BTC/ETH)**: 240 Menit (4 Jam)
     - **DXY & US10Y**: 360 Menit (6 Jam)
   - Timer hitung mundur real-time: `⏳ Masa Berlaku Sinyal (TTL): 02:43:15`.
   - Jika order limit tidak terisi dalam jendela waktu atau struktur harga ditembus sebelum entry, sinyal terkunci menjadi `EXPIRED / CANCELLED`.

---

## 🚀 Cara Menjalankan Terminal

### 1. Masuk ke Direktori Proyek
```bash
cd /home/canary1/.gemini/antigravity/scratch/macro-signal-terminal
```

### 2. Jalankan Server Web
```bash
python3 server.py
```

### 3. Buka di Browser
Akses URL:
```
http://localhost:8080
```

---

## 📁 Struktur Berkas

```
macro-signal-terminal/
├── index.html          # Web terminal interaktif dengan UI dark glassmorphism modern
├── signal-engine.js    # Mesin kalibrasi kuantitatif multi-faktor terintegrasi
├── theme.css           # Styling cyberpunk terminal, animasi glowing & kartu eksekusi
├── server.py           # Web server Python ringan dengan API proxy quotes & CORS bypass
├── run_agent.py        # Agent CLI: analisis rule-based + MacroIntel engine
├── requirements-agent.txt # Dependensi Python untuk agent
├── agent/              # Modul agent (data, sentiment, indikator, risk, MacroIntel bridge)
├── README.md           # Dokumentasi teknis & panduan lengkap
└── data/               # Data historis bar 1m, HTF harian, sentimen, dan kalender
    ├── calendar.json   # Kalender ekonomi global dan US high/medium impact
    ├── markets.json    # Bar 1 menit 270 periode untuk XAU, BTC, ETH, NAS100, US500, DXY, US10Y
    ├── indices.json    # Snapshot harga indeks S&P 500 & Nasdaq 100
    ├── crypto.json     # Snapshot harga BTC/USD & ETH/USD
    ├── sentiment.json  # Data yield 10Y riil/nominal, DXY, implied Fed rate, dan ETF flows
    └── htf.json        # Bar harian historis (Yahoo Finance) untuk analisa struktur HTF
```


---

## 🤖 Agent AI (Analisis Pasar)

Integrasi agent untuk membantu analisa sentimen dan sinyal market (BTC/ETH) menggunakan data live + Fear & Greed publik + MacroIntel `signal-engine.js`.

### Jalankan Agent

```bash
pip install -r requirements-agent.txt
python3 run_agent.py --symbols BTC-USD ETH-USD --engine both
```

Mode:
- `--engine rule` : rule-based agent
- `--engine macrointel` : MacroIntel engine
- `--engine both` : gabungan (default)

Output disimpan ke `logs/latest_signals.json`. Opsional: set `OPENROUTER_API_KEY` di `.env` untuk komentar LLM. Agent ini alat analisis, **bukan jaminan profit**.
