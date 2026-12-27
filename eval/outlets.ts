/** Which sites count as what, for the report. */
export const OWN_SITES: Record<string, string[]> = {
  razorpay: ["razorpay.com"],
  postman: ["postman.com"],
  zerodha: ["zerodha.com"],
  swiggy: ["swiggy.com", "swiggy.in"],
  cred: ["cred.club"],
  freshworks: ["freshworks.com"],
  atlassian: ["atlassian.com"],
  flipkart: ["flipkart.com", "flipkart.net"],
  groww: ["groww.in"],
  chargebee: ["chargebee.com"],
  ather: ["atherenergy.com"],
  slice: ["sliceit.com", "slicepay.in", "slicebank.com", "slice.bank.in"],
  apollo: ["apollohospitals.com", "apollo247.com"],
  asianpaints: ["asianpaints.com"],
  deloitte: ["deloitte.com"],
  titan: ["titan.co.in", "titancompany.in", "tanishq.co.in"],
  delhivery: ["delhivery.com"],
  teachforindia: ["teachforindia.org"],
  nykaa: ["nykaa.com"],
  tatasteel: ["tatasteel.com"],
};

/** The same list the app prefers, so "news from a known outlet" goes up partly by design. */
export { OUTLETS } from "../src/lib/news";

/** Sites that mostly copy, list or summarise what others wrote. */
export const AGGREGATORS = [
  "msn.com", "simplywall.st", "marketscreener.com", "investing.com", "tipranks.com", "marketbeat.com", "stocktitan.net",
  "scanx.trade", "devdiscourse.com", "latestly.com", "newsbytesapp.com", "tracxn.com", "crunchbase.com", "zoominfo.com",
  "pitchbook.com", "growjo.com", "owler.com", "craft.co", "leadiq.com", "rocketreach.co", "cbinsights.com", "dealroom.co",
  "autobound.ai", "merlin.computer", "everydev.ai", "happierleads.com", "tamtam.ai", "startuptalky.com", "biznewses.com", "whalesbook.com", "tradingview.com", "seekingalpha.com", "finance.yahoo.com", "yahoo.com",
  "benzinga.com", "globaldata.com", "getlatka.com", "canvasbusinessmodel.com", "portersfiveforce.com", "matrixbcg.com",
];
