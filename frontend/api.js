class SlurmAPI{
    constructor(baseURL='http://localhost:5000') {
        this.baseURL = baseURL;
        this.endpoints = {
            'jobs': '/api/jobs',
            'clusterInfo': '/api/cluster_info',
            'cancelJob': job_id => `/api/jobs/${job_id}/cancel`,
            'jobHistory': '/api/jobs/history'
        }
    }
    async makeRequest(endpoint,options={}) {
        const url = this.baseURL + endpoint;
        const config = { headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options};
        try {
            const response = await fetch(url, config);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Error making request:', error);
            throw error;
        }
    }
    async getJobs() {
        return await this.makeRequest(this.endpoints.jobs);
    }
    async getClusterInfo() {
        return await this.makeRequest(this.endpoints.clusterInfo);
    }
    async cancelJob(job_id) {
        return await this.makeRequest(this.endpoints.cancelJob(job_id), {
            method: 'POST'
        });
    }
    async getJobHistory() {
        return await this.makeRequest(this.endpoints.jobHistory);
    }

}
const api = new SlurmAPI();
