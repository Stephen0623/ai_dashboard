import type { StoryRecord } from "./types";

const ADO_ORG = process.env.ADO_ORG || "";
const ADO_PROJECT = process.env.ADO_PROJECT || "";
const ADO_PAT = process.env.ADO_PAT || "";

export async function fetchStories(): Promise<StoryRecord[]> {
  if (!ADO_PAT || !ADO_ORG || !ADO_PROJECT) return [];

  const auth = "Basic " + Buffer.from(":" + ADO_PAT).toString("base64");
  const h = { Authorization: auth, "Content-Type": "application/json" };

  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 90);
  const wiql = `Select [System.Id] From WorkItems Where [System.TeamProject] = @project And [System.WorkItemType] in ('User Story','Product Backlog Item') And [System.ChangedDate] >= '${fromDate.toISOString().split("T")[0]}'`;

  const wiqlRes = await fetch(
    `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/wit/wiql?api-version=7.1`,
    { method: "POST", headers: h, body: JSON.stringify({ query: wiql }) }
  );
  if (!wiqlRes.ok) return [];
  const wiqlData = await wiqlRes.json();
  const ids: number[] = (wiqlData.workItems || []).map((w: any) => w.id);
  if (ids.length === 0) return [];

  const batchRes = await fetch(
    `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/wit/workitemsbatch?api-version=7.1`,
    {
      method: "POST",
      headers: h,
      body: JSON.stringify({
        ids: ids.slice(0, 200),
        fields: [
          "System.Id", "System.Title", "System.State",
          "System.IterationPath", "Microsoft.VSTS.Scheduling.StoryPoints",
          "System.ChangedDate",
        ],
      }),
    }
  );
  if (!batchRes.ok) return [];
  const batchData = await batchRes.json();

  return (batchData.value || []).map((item: any) => ({
    id: item.id,
    title: item.fields["System.Title"] || "",
    state: item.fields["System.State"] || "",
    iteration: item.fields["System.IterationPath"] || "",
    story_points: item.fields["Microsoft.VSTS.Scheduling.StoryPoints"] ?? null,
    changed_date: item.fields["System.ChangedDate"] || "",
  }));
}
