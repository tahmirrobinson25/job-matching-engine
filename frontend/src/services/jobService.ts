import {API_URL} from "../config/api";
import type { Filters } from "../types.ts";

export const getJobsUrl = (filters: Filters, page: number) :string => {
    const params = new URLSearchParams({
    title: filters.title,
    location: filters.location,
    type: filters.type,
    salary: filters.salary,
    page: String(page)
});
  
return API_URL + "/jobs?" + params.toString();
};

export const getJobs = async (filters: Filters, page: number) => {
    const url = getJobsUrl(filters, page);

    const response = await fetch(url);

    if (!response.ok) {
    throw new Error('Failed to fetch jobs');
}
}
