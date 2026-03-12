import { type ClientConfig, createClient } from "next-sanity";

const config: ClientConfig = {
  apiVersion: "2023-05-03",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "ijtbu875",
  useCdn: process.env.NODE_ENV === "production",
};

export const sanityClient = createClient(config);
