export const INDIA_STATE_REGIONS: Record<string, string> = {
  "andaman-and-nicobar-islands": "Islands",
  "andhra-pradesh": "South",
  "arunachal-pradesh": "Northeast",
  assam: "Northeast",
  bihar: "East",
  chandigarh: "North",
  chhattisgarh: "Central",
  "dadra-and-nagar-haveli-and-daman-and-diu": "West",
  delhi: "North",
  goa: "West",
  gujarat: "West",
  haryana: "North",
  "himachal-pradesh": "North",
  "jammu-and-kashmir": "North",
  jharkhand: "East",
  karnataka: "South",
  kerala: "South",
  ladakh: "North",
  lakshadweep: "Islands",
  "madhya-pradesh": "Central",
  maharashtra: "West",
  manipur: "Northeast",
  meghalaya: "Northeast",
  mizoram: "Northeast",
  nagaland: "Northeast",
  odisha: "East",
  puducherry: "South",
  punjab: "North",
  rajasthan: "North",
  sikkim: "Northeast",
  "tamil-nadu": "South",
  telangana: "South",
  tripura: "Northeast",
  "uttar-pradesh": "North",
  uttarakhand: "North",
  "west-bengal": "East",
};

export const INDIA_REGION_ORDER = ["South", "West", "North", "East", "Central", "Northeast", "Islands"];

export function regionForStateSlug(slug?: string | null): string {
  if (!slug) return "India";
  return INDIA_STATE_REGIONS[slug] || "India";
}
