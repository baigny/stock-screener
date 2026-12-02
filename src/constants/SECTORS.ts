import type { Sector } from "../types/stock";

const SECTORS: ReadonlyArray<{
  name: Sector;
  count: number;
  industries: readonly string[];
  pe: number;
  beta: number;
  yield: number;
}> = [
  {
    name: "Banking",
    count: 750,
    industries: ["Private Banks", "NBFC"],
    pe: 18.5,
    beta: 1.1,
    yield: 1.2,
  },
  {
    name: "IT",
    count: 600,
    industries: ["IT Services", "Software"],
    pe: 25,
    beta: 0.85,
    yield: 1.5,
  },
  {
    name: "Pharma",
    count: 500,
    industries: ["Pharmaceuticals", "Diagnostics"],
    pe: 30,
    beta: 0.7,
    yield: 0.8,
  },
  {
    name: "FMCG",
    count: 400,
    industries: ["Packaged Foods", "Personal Care"],
    pe: 35,
    beta: 0.6,
    yield: 1.8,
  },
  {
    name: "Auto",
    count: 350,
    industries: ["Automobiles", "Auto Components"],
    pe: 22,
    beta: 1.05,
    yield: 1,
  },
  {
    name: "Metal",
    count: 300,
    industries: ["Steel", "Mining"],
    pe: 12,
    beta: 1.4,
    yield: 2.5,
  },
  {
    name: "Energy",
    count: 300,
    industries: ["Power", "Oil & Gas"],
    pe: 14,
    beta: 0.95,
    yield: 3,
  },
  {
    name: "Realty",
    count: 350,
    industries: ["Real Estate", "Construction"],
    pe: 20,
    beta: 1.3,
    yield: 0.5,
  },
  {
    name: "Telecom",
    count: 100,
    industries: ["Wireless", "Telecom Infrastructure"],
    pe: 28,
    beta: 0.9,
    yield: 0.3,
  },
  {
    name: "Media",
    count: 100,
    industries: ["Broadcasting", "Publishing"],
    pe: 28,
    beta: 0.9,
    yield: 0.3,
  },
  {
    name: "Infrastructure",
    count: 400,
    industries: ["Capital Goods", "Engineering"],
    pe: 18,
    beta: 1.15,
    yield: 1,
  },
  {
    name: "Others",
    count: 350,
    industries: ["Chemicals & Fertilisers"],
    pe: 22,
    beta: 0.8,
    yield: 1.2,
  },
  {
    name: "Others",
    count: 500,
    industries: ["Textiles", "Paper"],
    pe: 16,
    beta: 1,
    yield: 1.5,
  },
];

export default SECTORS;
