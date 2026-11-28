const fs = require('fs');

const universe = [
  { sym: 'RELIANCE', name: 'reliance', aliases: ['reliance industries', 'ril'] },
  { sym: 'TCS', name: 'tcs', aliases: ['tata consultancy', 'tata consultancy services'] },
  { sym: 'HDFCBANK', name: 'hdfc bank', aliases: ['hdfc', 'hdfcbank'] },
  { sym: 'INFY', name: 'infosys', aliases: ['infy'] },
  { sym: 'ICICIBANK', name: 'icici bank', aliases: ['icici', 'icicibank'] },
  { sym: 'SBIN', name: 'sbi', aliases: ['state bank of india', 'sbin', 'state bank'] },
  { sym: 'BHARTIARTL', name: 'bharti airtel', aliases: ['airtel', 'bharti'] },
  { sym: 'ITC', name: 'itc', aliases: ['itc limited'] },
  { sym: 'KOTAKBANK', name: 'kotak bank', aliases: ['kotak mahindra bank', 'kotak'] },
  { sym: 'LT', name: 'larsen and toubro', aliases: ['lt', 'l&t', 'larson'] },
  { sym: 'AXISBANK', name: 'axis bank', aliases: ['axis'] },
  { sym: 'HINDUNILVR', name: 'hindustan unilever', aliases: ['hul', 'unilever'] },
  { sym: 'BAJFINANCE', name: 'bajaj finance', aliases: ['bajfinance'] },
  { sym: 'MARUTI', name: 'maruti', aliases: ['maruti suzuki'] },
  { sym: 'SUNPHARMA', name: 'sun pharma', aliases: ['sun pharmaceutical'] },
  { sym: 'TITAN', name: 'titan', aliases: ['titan company'] },
  { sym: 'ADANIENT', name: 'adani enterprises', aliases: ['adanient'] },
  { sym: 'ADANIPORTS', name: 'adani ports', aliases: ['adanimports', 'mundra port'] },
  { sym: 'ULTRACEMCO', name: 'ultratech cement', aliases: ['ultratech'] },
  { sym: 'ASIANPAINT', name: 'asian paints', aliases: ['asianpaint'] },
  { sym: 'COALINDIA', name: 'coal india', aliases: ['cil'] },
  { sym: 'NTPC', name: 'ntpc', aliases: ['ntpc limited'] },
  { sym: 'ONGC', name: 'ongc', aliases: ['oil and natural gas'] },
  { sym: 'POWERGRID', name: 'power grid', aliases: ['powergrid', 'pgcil'] },
  { sym: 'TATASTEEL', name: 'tata steel', aliases: ['tatasteel'] },
  { sym: 'JSWSTEEL', name: 'jsw steel', aliases: ['jswsteel'] },
  { sym: 'MM', name: 'mahindra and mahindra', aliases: ['m&m', 'mahindra'] },
  { sym: 'TRENT', name: 'trent', aliases: ['westside', 'zudio'] },
  { sym: 'TATACHEM', name: 'tata chemicals', aliases: ['tatachem'] },
  { sym: 'TATAPOWER', name: 'tata power', aliases: ['tatapower'] },
  { sym: 'TATAMOTORS', name: 'tata motors', aliases: ['tatamotors', 'tata motor'] },
  { sym: 'TATACONSUM', name: 'tata consumer', aliases: ['tataconsum'] },
  { sym: 'TECHM', name: 'tech mahindra', aliases: ['techm'] },
  { sym: 'WIPRO', name: 'wipro', aliases: ['wipro limited'] },
  { sym: 'HCLTECH', name: 'hcl tech', aliases: ['hcltech', 'hcl technologies'] },
  { sym: 'LTIM', name: 'ltimindtree', aliases: ['ltim', 'mindtree'] },
  { sym: 'BAJAJFINSV', name: 'bajaj finserv', aliases: ['bajfinsv'] },
  { sym: 'EICHERMOT', name: 'eicher motors', aliases: ['eichermot', 'royal enfield'] },
  { sym: 'HEROMOTOCO', name: 'hero motocorp', aliases: ['heromotoco', 'hero'] },
  { sym: 'DRREDDY', name: 'dr reddy', aliases: ['drreddys', 'dr reddys'] },
  { sym: 'CIPLA', name: 'cipla', aliases: ['cipla limited'] },
  { sym: 'APOLLOHOSP', name: 'apollo hospitals', aliases: ['apollohosp'] },
  { sym: 'DIVISLAB', name: 'divis lab', aliases: ['divislab', 'divi labs'] },
  { sym: 'NESTLEIND', name: 'nestle india', aliases: ['nestle'] },
  { sym: 'BRITANNIA', name: 'britannia', aliases: ['britannia industries'] },
  { sym: 'BPCL', name: 'bpcl', aliases: ['bharat petroleum'] },
  { sym: 'IOC', name: 'ioc', aliases: ['indian oil'] },
  { sym: 'GRASIM', name: 'grasim', aliases: ['grasim industries'] },
  { sym: 'BEL', name: 'bel', aliases: ['bharat electronics'] },
  { sym: 'HAL', name: 'hal', aliases: ['hindustan aeronautics'] },
  { sym: 'BHEL', name: 'bhel', aliases: ['bharat heavy electricals'] },
  { sym: 'MAZDOCK', name: 'mazdock', aliases: ['mazagon dock'] },
  { sym: 'COCHINSHIP', name: 'cochin shipyard', aliases: ['cochinship'] },
  { sym: 'GRSE', name: 'grse', aliases: ['garden reach'] },
  { sym: 'BDL', name: 'bdl', aliases: ['bharat dynamics'] },
  { sym: 'RVNL', name: 'rvnl', aliases: ['rail vikas nigam'] },
  { sym: 'IRFC', name: 'irfc', aliases: ['indian railway finance'] },
  { sym: 'IRCON', name: 'ircon', aliases: ['ircon international'] },
  { sym: 'RAILTEL', name: 'railtel', aliases: ['railtel corporation'] },
  { sym: 'TITAGARH', name: 'titagarh', aliases: ['titagarh rail systems'] },
  { sym: 'JWL', name: 'jupiter wagons', aliases: ['jwl'] },
  { sym: 'RITES', name: 'rites', aliases: ['rites limited'] },
  { sym: 'BEML', name: 'beml', aliases: ['beml limited'] },
  { sym: 'PFC', name: 'pfc', aliases: ['power finance corp'] },
  { sym: 'RECLTD', name: 'rec limited', aliases: ['recltd', 'rec'] },
  { sym: 'IREDA', name: 'ireda', aliases: ['indian renewable energy'] },
  { sym: 'NHPC', name: 'nhpc', aliases: ['nhpc limited'] },
  { sym: 'SJVN', name: 'sjvn', aliases: ['satluj jal vidyut'] },
  { sym: 'SUZLON', name: 'suzlon', aliases: ['suzlon energy'] },
  { sym: 'ZOMATO', name: 'zomato', aliases: ['zomato limited'] },
  { sym: 'PAYTM', name: 'paytm', aliases: ['one97 communications'] },
  { sym: 'JIOFIN', name: 'jio financial', aliases: ['jiofin'] },
  { sym: 'SWIGGY', name: 'swiggy', aliases: ['swiggy limited'] },
  { sym: 'NYKAA', name: 'nykaa', aliases: ['fsn e-commerce'] },
  { sym: 'POLICYBZR', name: 'policybazaar', aliases: ['pb fintech', 'policybzr'] },
  { sym: 'NCC', name: 'ncc', aliases: ['ncc limited', 'nagarjuna construction'] },
  { sym: 'NBCC', name: 'nbcc', aliases: ['nbcc india'] },
  { sym: 'GMRINFRA', name: 'gmr infra', aliases: ['gmr airports'] },
  { sym: 'IRB', name: 'irb infra', aliases: ['irb infrastructure'] },
  { sym: 'KNRCON', name: 'knr constructions', aliases: ['knrcon'] },
  { sym: 'PNCINFRA', name: 'pnc infratech', aliases: ['pncinfra'] },
  { sym: 'ASHOKLEY', name: 'ashok leyland', aliases: ['ashokley'] },
  { sym: 'TVSMOTOR', name: 'tvs motor', aliases: ['tvsmotor'] },
  { sym: 'MOTHERSON', name: 'motherson', aliases: ['samvardhana motherson'] },
  { sym: 'SONACOMS', name: 'sona blw', aliases: ['sonacoms'] },
  { sym: 'EXIDEIND', name: 'exide industries', aliases: ['exideind', 'exide'] },
  { sym: 'AMARAJABAT', name: 'amara raja', aliases: ['amarajabat', 'amara raja energy'] },
  { sym: 'FEDERALBNK', name: 'federal bank', aliases: ['federalbnk'] },
  { sym: 'IDFCFIRSTB', name: 'idfc first bank', aliases: ['idfcfirstb', 'idfc first'] },
  { sym: 'BANDHANBNK', name: 'bandhan bank', aliases: ['bandhanbnk'] },
  { sym: 'AUBANK', name: 'au small finance bank', aliases: ['aubank', 'au bank'] },
  { sym: 'BANKBARODA', name: 'bank of baroda', aliases: ['bob', 'bankbaroda'] },
  { sym: 'CANBK', name: 'canara bank', aliases: ['canbk'] },
  { sym: 'PNB', name: 'pnb', aliases: ['punjab national bank'] },
  { sym: 'INDIANB', name: 'indian bank', aliases: ['indianb'] },
  { sym: 'UNIONBANK', name: 'union bank', aliases: ['unionbank', 'union bank of india'] },
  { sym: 'PERSISTENT', name: 'persistent systems', aliases: ['persistent'] },
  { sym: 'COFORGE', name: 'coforge', aliases: ['niit tech'] },
  { sym: 'MPHASIS', name: 'mphasis', aliases: ['mphasis limited'] },
  { sym: 'LTTS', name: 'l&t technology', aliases: ['ltts'] },
  { sym: 'TATAELXSI', name: 'tata elxsi', aliases: ['tataelxsi'] },
  { sym: 'KPITTECH', name: 'kpit tech', aliases: ['kpittech', 'kpit'] },
  { sym: 'CYIENT', name: 'cyient', aliases: ['cyient limited'] },
  { sym: 'DIXON', name: 'dixon tech', aliases: ['dixon technologies', 'dixon'] },
  { sym: 'KAYNES', name: 'kaynes tech', aliases: ['kaynes technology', 'kaynes'] },
  { sym: 'SYRMA', name: 'syrma sgs', aliases: ['syrma'] },
  { sym: 'AMBER', name: 'amber enterprises', aliases: ['amber'] },
  { sym: 'CDSL', name: 'cdsl', aliases: ['central depository services'] },
  { sym: 'BSE', name: 'bse', aliases: ['bombay stock exchange', 'bse limited'] },
  { sym: 'MCX', name: 'mcx', aliases: ['multi commodity exchange'] },
  { sym: 'CAMS', name: 'cams', aliases: ['computer age management'] },
  { sym: 'ANGELONE', name: 'angel one', aliases: ['angelone', 'angel broking'] },
  { sym: 'DEEPAKNTR', name: 'deepak nitrite', aliases: ['deepakntr'] },
  { sym: 'SRF', name: 'srf', aliases: ['srf limited'] },
  { sym: 'NAVINFLUOR', name: 'navin fluorine', aliases: ['navinfluor'] },
  { sym: 'FLUOROCHEM', name: 'gujarat fluorochemicals', aliases: ['fluorochem'] },
  { sym: 'PIDILITIND', name: 'pidilite', aliases: ['pidilitind', 'fevicol'] },
  { sym: 'ASTRAL', name: 'astral', aliases: ['astral pipes', 'astral limited'] },
  { sym: 'POLYCAB', name: 'polycab', aliases: ['polycab india'] },
  { sym: 'KEI', name: 'kei industries', aliases: ['kei'] },
  { sym: 'HAVELLS', name: 'havells', aliases: ['havells india'] },
  { sym: 'VOLTAS', name: 'voltas', aliases: ['voltas limited'] },
  { sym: 'BLUESTARCO', name: 'blue star', aliases: ['bluestarco'] },
  { sym: 'CGPOWER', name: 'cg power', aliases: ['cgpower'] },
  { sym: 'ABB', name: 'abb india', aliases: ['abb'] },
  { sym: 'SIEMENS', name: 'siemens', aliases: ['siemens india'] },
  { sym: 'CUMMINSIND', name: 'cummins india', aliases: ['cumminsind', 'cummins'] },
  { sym: 'HINDZINC', name: 'hindustan zinc', aliases: ['hindzinc'] },
  { sym: 'NMDC', name: 'nmdc', aliases: ['nmdc limited'] },
  { sym: 'SAIL', name: 'sail', aliases: ['steel authority of india'] },
  { sym: 'NATIONALUM', name: 'nalco', aliases: ['nationalum', 'national aluminium'] },
  { sym: 'JINDALSTEL', name: 'jindal steel', aliases: ['jindalstel', 'jspl'] },
  { sym: 'VEDL', name: 'vedanta', aliases: ['vedl', 'vedanta limited'] },
  { sym: 'PRESTIGE', name: 'prestige estates', aliases: ['prestige'] },
  { sym: 'DLF', name: 'dlf', aliases: ['dlf limited'] },
  { sym: 'GODREJPROP', name: 'godrej properties', aliases: ['godrejprop'] },
  { sym: 'OBEROIRLTY', name: 'oberoi realty', aliases: ['oberoirlty'] },
  { sym: 'BRIGADE', name: 'brigade enterprises', aliases: ['brigade'] },
  { sym: 'SOBHA', name: 'sobha', aliases: ['sobha limited'] },
  { sym: 'PHOENIXLTD', name: 'phoenix mills', aliases: ['phoenixltd'] },
  { sym: 'AUROPHARMA', name: 'aurobindo pharma', aliases: ['auropharma'] },
  { sym: 'LUPIN', name: 'lupin', aliases: ['lupin limited'] },
  { sym: 'ALKEM', name: 'alkem labs', aliases: ['alkem'] },
  { sym: 'TORNTPHARM', name: 'torrent pharma', aliases: ['torntpharm'] },
  { sym: 'GLENMARK', name: 'glenmark', aliases: ['glenmark pharma'] },
  { sym: 'BIOCON', name: 'biocon', aliases: ['biocon limited'] },
  { sym: 'GRANULES', name: 'granules india', aliases: ['granules'] },
  { sym: 'ZYDUSLIFE', name: 'zydus lifesciences', aliases: ['zyduslife', 'cadila'] },
  { sym: 'MANKIND', name: 'mankind pharma', aliases: ['mankind'] },
  { sym: 'MAXHEALTH', name: 'max healthcare', aliases: ['maxhealth'] },
  { sym: 'FORTIS', name: 'fortis healthcare', aliases: ['fortis'] },
  { sym: 'MEDANTA', name: 'medanta', aliases: ['global health'] },
  { sym: 'JUBLFOOD', name: 'jubilant foodworks', aliases: ['jublfood', 'dominos'] },
  { sym: 'DEVYANI', name: 'devyani international', aliases: ['devyani', 'kfc'] },
  { sym: 'WESTLIFE', name: 'westlife foodworld', aliases: ['westlife', 'mcdonalds'] },
  { sym: 'VBL', name: 'varun beverages', aliases: ['vbl', 'pepsi'] },
  { sym: 'KALYANKJIL', name: 'kalyan jewellers', aliases: ['kalyankjil'] },
  { sym: 'SENCO', name: 'senco gold', aliases: ['senco'] },
  { sym: 'DMART', name: 'dmart', aliases: ['avenue supermarts'] },
  { sym: 'ESCORTS', name: 'escorts kubota', aliases: ['escorts'] },
  { sym: 'BALKRISIND', name: 'balkrishna industries', aliases: ['balkrisind', 'bkt tires'] },
  { sym: 'MRF', name: 'mrf', aliases: ['mrf tyres'] },
  { sym: 'APOLLOTYRE', name: 'apollo tyres', aliases: ['apollotyre'] },
  { sym: 'IRCTC', name: 'irctc', aliases: ['indian railway catering'] },
  { sym: 'HUDCO', name: 'hudco', aliases: ['housing and urban development'] },
  { sym: 'MUTHOOTFIN', name: 'muthoot finance', aliases: ['muthootfin'] },
  { sym: 'MANAPPURAM', name: 'manappuram finance', aliases: ['manappuram'] },
  { sym: 'CHOLAFIN', name: 'cholamandalam investment', aliases: ['cholafin'] },
  { sym: 'SHRIRAMFIN', name: 'shriram finance', aliases: ['shriramfin'] },
  { sym: 'LICHSGFIN', name: 'lic housing finance', aliases: ['lichsgfin'] },
  { sym: 'LICI', name: 'lic of india', aliases: ['lici', 'lic'] },
  { sym: 'SBICARD', name: 'sbi cards', aliases: ['sbicard'] }
];

const patterns = [
  'why {SYM} is falling from 1 year',
  '{SYM} balance sheet and total debt condition',
  'is {SYM} overvalued at current market price',
  'what is the forward PE and EV/EBITDA of {SYM}',
  '{SYM} management concall takeaways and margin guidance',
  'can i accumulate {SYM} on current dip for 2 to 3 years',
  '{SYM} promoter pledging percentage and institutional holding trend',
  '{SYM} order book status and revenue execution visibility',
  'government policy impact and budget allocation for {SYM}',
  '{SYM} quarterly result analysis PAT growth YoY and operating margin',
  '{SYM} key business risks competitive moat and peer comparison',
  'what is the tactical support and resistance level for {SYM}',
  '{SYM} export exposure and currency fluctuation impact',
  '{SYM} dividend yield track record and free cash flow generation',
  '{SYM} 200 SMA support level and technical chart structure',
  '{SYM} working capital cycle days and debtor collection efficiency',
  'why did {SYM} drop after quarterly earnings announcement',
  'is {SYM} in overbought or oversold zone on daily and weekly RSI',
  '{SYM} capacity expansion capex plan for FY26 and FY27',
  '{SYM} raw material cost pressure and EBITDA margin trajectory',
  // Hinglish patterns
  '{SYM} me itna bada fall kyu aa raha hai pichle kuch mahino se',
  'kya mai {SYM} ko current rate pe buy kar sakta hu long term ke liye',
  '{SYM} ka balance sheet kaisa hai kitna karz hai company par',
  '{SYM} ka agla target kya ban sakta hai aur support kaha hai',
  '{SYM} me FII aur DII ne holding badhai ya kam ki hai',
  '{SYM} me loss me hu kya hold karu ya nikal jau',
  '{SYM} ka concall me management ne kya guidance diya hai',
  '{SYM} me breakout confirmation mila hai kya volume ke sath',
  'bhai {SYM} ke baare me deep institutional view batao',
  '{SYM} me fresh entry lena safe hai ya correction aayega'
];

const macroQueries = [
  'aaj market me itna crash kyu aaya kya reason tha',
  'crude oil spike hone se Indian market pe kya asar hoga',
  'US dollar index DXY rise hone ka nifty pe kya impact padta hai',
  'RBI monetary policy repo rate decision market view',
  'FII cash market selling and DII buying figures today',
  'fii dii net activity data analysis',
  'best ETF to invest on market dip for next 5 years',
  'GoldBeES vs SilverBeES portfolio allocation rule',
  'Nifty 50 PE ratio valuation historical band',
  'Bank Nifty future outlook and key banking drivers',
  'solar and renewable energy sector long term outlook',
  'defense sector order book execution and valuation check',
  'railway stocks me itna correction kyu aaya',
  'IT sector recovery timeline and US BFSI spending',
  'chemical sector margin bottom out kab hoga',
  'auto sector retail sales and festival inventory trends',
  'pharma sector US FDA inspection compliance risk',
  'PSU stocks dividend yield vs private peers comparison',
  'all weather ETF radar bucket review',
  '/etf bucket status and live discount check'
];

const generated = [];
const seen = new Set();

// 1. Generate across all universe stocks
universe.forEach(u => {
  patterns.forEach(p => {
    // Generate with symbol
    const q1 = p.replace(/{SYM}/g, u.sym);
    if (!seen.has(q1.toLowerCase())) {
      seen.add(q1.toLowerCase());
      generated.push(q1);
    }
    // Generate with name/alias for some
    if (u.aliases && u.aliases.length > 0) {
      const alias = u.aliases[0];
      const q2 = p.replace(/{SYM}/g, alias);
      if (!seen.has(q2.toLowerCase())) {
        seen.add(q2.toLowerCase());
        generated.push(q2);
      }
    }
  });
});

// 2. Add macro queries
macroQueries.forEach(mq => {
  if (!seen.has(mq.toLowerCase())) {
    seen.add(mq.toLowerCase());
    generated.push(mq);
  }
});

// Limit to exactly 5,000 distinct queries
const final5000 = generated.slice(0, 5000);

console.log(`Generated Total Queries: ${generated.length}`);
console.log(`Exporting exactly ${final5000.length} distinct queries to test_5000_stress.json...`);

fs.writeFileSync('test_5000_stress.json', JSON.stringify(final5000, null, 2));
console.log('Successfully written to test_5000_stress.json!');
