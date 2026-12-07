import { tool } from "langchain";
import * as z from "zod";

export const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  {
    topic: "scholarship",
    information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship.",
  },
];

const TOPIC_ALIASES = {
  attend: "attendance",
  exam: "examination",
  exams: "examination",
  examinations: "examination",
  fee: "fees",
  tuition: "fees",
  assignment: "assignments",
  scholarships: "scholarship",
};

export function lookupUniversityInfo(topic) {
  if (typeof topic !== "string" || !topic.trim()) {
    return { found: false, topic: "", message: "No university policy found for this topic." };
  }

  const normalized = topic.trim().toLowerCase();
  const canonical = TOPIC_ALIASES[normalized] || normalized;
  const match = universityInformation.find((entry) => entry.topic.toLowerCase() === canonical);

  if (!match) {
    return {
      found: false,
      topic: normalized,
      message: "No university policy found for this topic.",
    };
  }

  return {
    found: true,
    topic: match.topic,
    information: match.information,
  };
}

export const universityInfoTool = tool(
  async ({ topic }) => {
    console.log("[Tool] get_university_information called:", JSON.stringify({ topic }));
    const result = lookupUniversityInfo(topic);
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      "Retrieve official university policy details for a topic such as attendance, examination, fees, library, assignments, or scholarship.",
    schema: z.object({
      topic: z
        .string()
        .min(1)
        .describe(
          "University policy topic to look up (attendance, examination, fees, library, assignments, or scholarship)."
        ),
    }),
  }
);
