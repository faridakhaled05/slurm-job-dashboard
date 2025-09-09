class JobDashboard{
    constructor(){
        this.jobs=[];
        this.filteredJobs=[];
        this.clusterInfo={};

        this.initializeElements();
        //this.fetchAndRenderJobs();
        this.bindEvents();
        
        
        if (document.getElementById('autoRefreshCheckbox').checked) {
            this.startAutoRefresh();
        }
        
    }
    
    // Utility function to format Unix timestamps
    formatTimestamp(timestamp) {
        if (!timestamp || timestamp === 'Unknown' || timestamp === 'N/A') {
            return 'N/A';
        }
        
        try {
            // Convert to number if it's a string
            const ts = typeof timestamp === 'string' ? parseInt(timestamp) : timestamp;
            
            // Check if it's a valid timestamp (not 0 or negative)
            if (isNaN(ts) || ts <= 0) {
                return 'N/A';
            }
            
            // Convert to Date object and format
            const date = new Date(ts * 1000); // Convert seconds to milliseconds
            
            // Check if date is valid
            if (isNaN(date.getTime())) {
                return 'N/A';
            }
            
            // Format for Egypt timezone (Cairo)
            const formattedDate = date.toLocaleString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
                timeZone: 'Africa/Cairo'
            });
            
            return formattedDate;
        } catch (error) {
            console.error('Error formatting timestamp:', error);
            return 'N/A';
        }
    }
    initializeElements(){
        this.jobsTableBody = document.getElementById('jobsTableBody');
        this.noJobsMessage = document.getElementById('noJobsMessage');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.refreshBtn = document.getElementById('refreshBtn');
        // filters
        this.stateFilter = document.getElementById('filterState');
        this.userFilter = document.getElementById('filterUser');
        this.partitionFilter = document.getElementById('filterPartition');
        //cards
        this.totalNodesElement = document.getElementById('totalNodes');
        this.availableNodesElement = document.getElementById('availableNodes');
        this.runningJobsElement = document.getElementById('runningJobs');
        this.pendingJobsElement = document.getElementById('pendingJobs');
       
        
        this.jobModal = document.getElementById('jobModal');
        this.closeJobsModalBtn = document.getElementById('closeJobsModal');
        this.modalJobsBody = document.getElementById('modalJobsBody');

        this.clusterModal = document.getElementById('clusterModal');
        this.closeClusterModalBtn = document.getElementById('closeClusterModal');
        this.modalClusterBody = document.getElementById('modalClusterBody');
        this.viewClusterInfoBtn = document.getElementById('viewClusterInfoBtn');
       
    }
    bindEvents(){
        this.autoRefreshCheckbox = document.getElementById('autoRefreshCheckbox');
        this.refreshBtn.addEventListener('click', () => this.fetchAndRenderJobs());
        this.autoRefreshCheckbox.addEventListener('change', (e) => {
            if(e.target.checked){
                this.startAutoRefresh();
            } else {
                this.stopAutoRefresh();
            }
        });
        document.getElementById('filterState').addEventListener('change', () => this.updateDashboard());
        document.getElementById('filterUser').addEventListener('input', () => this.updateDashboard());
        document.getElementById('filterPartition').addEventListener('input', () => this.updateDashboard());

        document.getElementById('clearFilters').addEventListener('click', () => {
            document.getElementById('filterState').value = "";
            document.getElementById('filterUser').value = "";
            document.getElementById('filterPartition').value = "";
            this.updateDashboard();
        });
        this.closeJobsModalBtn.addEventListener('click', () => this.closeJobsModal());
        
        // Add event listener for modal hidden event to reset modal content
        this.jobModal.addEventListener('hidden.bs.modal', () => {
            this.modalJobsBody.innerHTML = '';
        });

        this.closeClusterModalBtn.addEventListener('click', () => this.closeClusterModal());
        this.clusterModal.addEventListener('hidden.bs.modal', () => {
            this.modalClusterBody.innerHTML = '';
        });
        this.viewClusterInfoBtn.addEventListener('click', () => this.showClusterInfo());

    }
    async updateStatusCounts(){
        const response = await api.getClusterInfo();
        this.clusterInfo= response.data || {};
        const totalNodes = response.data.total_nodes;
        const availableNodes = response.data.available_nodes;
        const runningJobs = this.jobs.filter(job => job.state.toUpperCase() === 'RUNNING').length;
        const pendingJobs = this.jobs.filter(job => job.state.toUpperCase() === 'PENDING').length;

        this.totalNodesElement.textContent = totalNodes;
        this.availableNodesElement.textContent = availableNodes;
        this.runningJobsElement.textContent = runningJobs;
        this.pendingJobsElement.textContent = pendingJobs;
       
    
    }
    async fetchAndRenderJobs(){
        try{
            this.showLoading(true);
            const jobsResponse = await api.getJobs();
            this.jobs = jobsResponse.data || [];
            this.updateDashboard();
        } catch (error){
            console.error('Error fetching jobs:', error);
        }finally{
            this.showLoading(false);
        }
    }  
    updateDashboard(){
        this.applyFilters();
        this.updateStatusCounts();
    }
    applyFilters(){
        this.filteredJobs = this.jobs.filter(job => {
            const matchesState= !this.stateFilter.value || job.state.toUpperCase() === this.stateFilter.value.toUpperCase();
            const matchesUser =  !this.userFilter.value || job.user.toLowerCase().includes(this.userFilter.value.toLowerCase());
            const matchesPartition = !this.partitionFilter.value || job.partition.toLowerCase().includes(this.partitionFilter.value.toLowerCase());
            return matchesState && matchesUser && matchesPartition;
        });
        this.renderJobsTable();
    }
    renderJobsTable(){
            if(this.filteredJobs.length===0){
                this.jobsTableBody.innerHTML="";
                this.showNoJobs();
                return
            }
            this.hideNoJobs();
            this.jobsTableBody.innerHTML = this.filteredJobs.map(job =>{
                return(
                `<tr>
                    <td class="fw-bold text-center">${job.job_id}</td>
                    <td class="text-center">${job.name}</td>
                    <td class="text-center">${job.user}</td> 
                    <td class="text-center"><span class="badge status-${job.state.toLowerCase()}" >${job.state}</span></td>
                    <td class="text-center">${job.partition}</td>
                    <td class="text-center">${job.state === 'PENDING' ? (job.state_reason || job.nodes) : job.nodes}</td>
                    <td class="text-center">${job.cpus || 'N/A'}</td>
                    <td class="text-center">${job.memory || 'N/A'}</td>
                    <td class="text-center">${job.time_limit || 'N/A'}</td>
                    <td class="text-center">${this.renderActionBtns(job)}</td>
                    
                </tr>
                    `);
            }).join('');
            this.addActionBtnsEvents();
    }
    renderActionBtns(job){
        const buttons=[];
        if(job.state.toUpperCase() === 'PENDING' || job.state.toUpperCase() === 'RUNNING'){
            buttons.push(
                ` <button type="button" class="btn btn-outline-danger btn-sm " id="cancelBtn" data-job-id="${job.job_id}">
                    <i class="fa-solid fa-circle-stop"></i>
                    Cancel</button>`
            );
        }
        buttons.push(
            `<button type="button" class="btn btn-outline-secondary  btn-sm" id="detailsBtn" data-job-id="${job.job_id}">
                    <i class="fa-solid fa-circle-info"></i> Details</button>
                    `
        );
        return buttons.join(' ');
    }
    addActionBtnsEvents(){
        const actionBtns=this.jobsTableBody.querySelectorAll('#cancelBtn, #detailsBtn');
        actionBtns.forEach(btn=>{
            const jobId = btn.getAttribute('data-job-id');
            if(btn.id==='cancelBtn'){
                btn.addEventListener('click',  () => {
                    console.log(`Cancel button clicked for job ${jobId}`);
                    if(confirm(`Are you sure you want to cancel job ${jobId}?`)){
                        this.cancelJob(jobId);
                    }
                })
            }

            if(btn.id==='detailsBtn'){
                btn.addEventListener('click', () => {
                    this.showJobDetails(jobId);
                })
            }
                    
        });
    }

   async cancelJob(jobId){
     const response = await api.cancelJob(jobId);
     if(response.success){
        this.showNotification(`Job ${jobId} cancelled successfully`, 'success');
       // this.fetchAndRenderJobs();
     } else {
        alert(`Failed to cancel job ${jobId}: ${response.error}`);
     }
   }
    showJobDetails(jobId){
    console.log(`Showing details for job ${jobId}`);
    const job = this.jobs.find(j => j.job_id == jobId);
    
    if (!job) {
        console.error(`Job ${jobId} not found`);
        alert(`Job ${jobId} not found`);
        return;
    }
    
        // Create a better organized job details display
        let jobDetailsHTML = `
            <div class="row">
                <div class="col-md-6">
                    <div class="card mb-3">
                        <div class="card-header bg-light text-dark">
                            <h6 class="mb-0"><i class="fas fa-info-circle me-2"></i>Basic Information</h6>
                        </div>
                        <div class="card-body">
                            <div class="row mb-2">
                                <div class="col-4"><strong>Job ID:</strong></div>
                                <div class="col-8"><code class="text-primary">${job.job_id}</code></div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-4"><strong>Name:</strong></div>
                                <div class="col-8">${job.name}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-4"><strong>User:</strong></div>
                                <div class="col-8">${job.user}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-4"><strong>Status:</strong></div>
                                <div class="col-8">${job.state}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-4"><strong>Partition:</strong></div>
                                <div class="col-8">${job.partition}</div>
                            </div>
                            ${job.state === 'PENDING' && job.state_reason ? `
                            <div class="row mb-0">
                                <div class="col-4"><strong>Reason:</strong></div>
                                <div class="col-8"><span class="badge bg-warning text-dark">${job.state_reason}</span></div>
                            </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card mb-3">
                        <div class="card-header bg-light text-dark">
                            <h6 class="mb-0"><i class="fas fa-server me-2"></i>${job.state === 'PENDING' ? 'Pending Information' : 'Resource Allocation'}</h6>
                        </div>
                        <div class="card-body">
                            ${job.state === 'PENDING' ? `
                            <div class="row mb-2">
                                <div class="col-4"><strong>Reason:</strong></div>
                                <div class="col-8"><span class="badge bg-warning text-dark">${job.state_reason || 'Unknown'}</span></div>
                            </div>
                            
                            <div class="row mb-2">
                                <div class="col-4"><strong>Requested CPUs:</strong></div>
                                <div class="col-8">${job.cpus || 'N/A'}</div>
                            </div>
                            <div class="row mb-0">
                                <div class="col-4"><strong>Requested Memory:</strong></div>
                                <div class="col-8">${job.memory || 'N/A'}</div>
                            </div>
                            ` : `
                            <div class="row mb-2">
                                <div class="col-4"><strong>Nodes:</strong></div>
                                <div class="col-8">${job.nodes || 'N/A'}</div>
                            </div>
                            <div class="row mb-2">
                                <div class="col-4"><strong>CPUs:</strong></div>
                                <div class="col-8">${job.cpus || 'N/A'}</div>
                            </div>
                            <div class="row mb-0">
                                <div class="col-4"><strong>Memory:</strong></div>
                                <div class="col-8">${job.memory || 'N/A'}</div>
                            </div>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Add time information if available
        if (job.time_limit || job.submit_time || job.start_time || (job.end_time && job.state !== 'PENDING')) {
            jobDetailsHTML += `
                <div class="card mb-3">
                    <div class="card-header bg-light text-dark">
                        <h6 class="mb-0"><i class="fas fa-clock me-2"></i>Time Information</h6>
                    </div>
                    <div class="card-body">
                        <div class="row">
            `;
            
            if (job.time_limit) {
                jobDetailsHTML += `
                    <div class="col-md-6 mb-2">
                        <strong>Time Limit:</strong> ${job.time_limit}
                    </div>
                `;
            }
            
            if (job.submit_time) {
                jobDetailsHTML += `
                    <div class="col-md-6 mb-2">
                        <strong>Submit Time:</strong> <small class="text-muted">${this.formatTimestamp(job.submit_time)}</small>
                    </div>
                `;
            }
            
            if (job.start_time) {
                jobDetailsHTML += `
                    <div class="col-md-6 mb-2">
                        <strong>Start Time:</strong> <small class="text-muted">${this.formatTimestamp(job.start_time)}</small>
                    </div>
                `;
            }
            
            if (job.end_time && job.state !== 'PENDING') {
                jobDetailsHTML += `
                    <div class="col-md-6 mb-2">
                        <strong>End Time:</strong> <small class="text-muted">${this.formatTimestamp(job.end_time)}</small>
                    </div>
                `;
            }
            
            jobDetailsHTML += `
                        </div>
                    </div>
                </div>
            `;
        }
        
        this.modalJobsBody.innerHTML = jobDetailsHTML;
    this.openJobModal();
   }

    showClusterInfo() {
    console.log('Showing cluster info');
        
        // Create a more detailed cluster info display
        let clusterInfoHTML = `
            <div class="row">
                <div class="col-md-6">
                    <div class="card mb-3">
                        <div class="card-header bg-light text-dark">
                            <h6 class="mb-0"><i class="fas fa-server me-2"></i>Node Summary</h6>
                        </div>
                        <div class="card-body">
                            <p class="mb-2"><strong>Total Nodes:</strong> ${this.clusterInfo.total_nodes || 'N/A'}</p>
                            <p class="mb-2"><strong>Available Nodes:</strong> ${this.clusterInfo.available_nodes || 'N/A'}</p>
                            <p class="mb-0"><strong>Utilization:</strong> ${this.clusterInfo.total_nodes ? Math.round(((this.clusterInfo.total_nodes - this.clusterInfo.available_nodes) / this.clusterInfo.total_nodes) * 100) : 0}%</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card mb-3">
                        <div class="card-header bg-light text-dark">
                            <h6 class="mb-0"><i class="fas fa-chart-pie me-2"></i>Node States</h6>
                        </div>
                        <div class="card-body">
        `;
        
        // Add node state counts if available
        if (this.clusterInfo.state_counts) {
            Object.entries(this.clusterInfo.state_counts).forEach(([state, count]) => {
                clusterInfoHTML += `<p class="mb-1"><strong>${state}:</strong> <span class="badge text-dark">${count}</span></p>`;
            });
        } else {
            clusterInfoHTML += '<p class="text-muted">No state information available</p>';
        }
        
        clusterInfoHTML += `
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Add detailed node list if available
        if (this.clusterInfo.nodes && this.clusterInfo.nodes.length > 0) {
            clusterInfoHTML += `
                <div class="card">
                    <div class="card-header bg-dark text-white">
                        <h6 class="mb-0"><i class="fas fa-list me-2"></i>Detailed Node Information</h6>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-sm table-hover">
                                <thead>
                                    <tr>
                                        <th>Node Name</th>
                                        <th>State</th>
                                    </tr>
                                </thead>
                                <tbody>
            `;
            
            this.clusterInfo.nodes.forEach(node => {
                clusterInfoHTML += `
                    <tr>
                        <td><code>${node.node}</code></td>
                        <td><span class="badge text-dark fs-md">${node.state}</span></td>
                    </tr>
                `;
            });
            
            clusterInfoHTML += `
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }
        
        this.modalClusterBody.innerHTML = clusterInfoHTML;
    this.openClusterModal();
}
    

    showNotification(message, type = 'info') {
    //const toastId = `toast-${Date.now()}`;
    const bgClass = {
        success: 'bg-success',
        error: 'bg-danger',
        info: 'bg-primary',
        warning: 'bg-warning'
    }[type] || 'bg-secondary';

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white ${bgClass} border-0  fade`;
    //toast.id = toastId;
    toast.role = "alert";
    toast.ariaLive = "assertive";
    toast.ariaAtomic = "true";
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">
                ${message}
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;

    // Append to container
    document.querySelector('.toast-container').appendChild(toast);
    
    // Show toast
    const bsToast = new bootstrap.Toast(toast, { delay: 5000 });
    bsToast.show();

    // Auto-remove after hidden
    toast.addEventListener('hidden.bs.toast', () => toast.remove());
    }

    openJobModal() {
        const modal = new bootstrap.Modal(this.jobModal);
        modal.show();
    }
    closeJobsModal() {
        const modal = bootstrap.Modal.getInstance(this.jobModal);
        if (modal) {
            modal.hide();
        }
    }

    openClusterModal() {
        const modal = new bootstrap.Modal(this.clusterModal);
        modal.show();
    }
    closeClusterModal(){
        const modal = bootstrap.Modal.getInstance(this.clusterModal);
        if (modal) {
            modal.hide();
        }
    }

    startAutoRefresh() {
    if (this.eventSource) {
        this.eventSource.close();
    }
    
        console.log('Starting SSE connection...'); 
        
        // Show loading while establishing connection
        this.showLoading(true);
    
    this.eventSource = new EventSource('/api/jobs/stream');
    
    this.eventSource.onopen = () => {
        console.log('SSE connection opened');
        // Keep loading on until first data arrives
    };
    
    this.eventSource.onmessage = (event) => {
            console.log('SSE message received:', event.data); 
        
        try {
            const jobsResponse = JSON.parse(event.data);
                console.log('Parsed jobs response:', jobsResponse); 
            
            if (jobsResponse.success) {
                    // Show loading while processing
                    this.showLoading(true);
                    
                    // Only show active jobs (not finished ones)
                    const currentJobs = jobsResponse.current_jobs || [];
                    const activeJobs = currentJobs.filter(job => {
                        const state = job.state.toUpperCase();
                        return !['COMPLETED', 'FAILED', 'CANCELLED', 'TIMEOUT'].includes(state);
                    });
                    
                    this.jobs = activeJobs;
                    
                    // Hide loading after processing
                    this.showLoading(false);
                    
                    // Update dashboard and handle no jobs case
                    this.updateDashboard();
                    
                    // Log what we're showing
                    console.log('Active jobs:', activeJobs);
                    console.log('Filtered out finished jobs:', currentJobs.length - activeJobs.length);
            } else {
                console.error('Error from SSE:', jobsResponse.error);
                this.showLoading(false);
            }
        } catch (error) {
            console.error('Error parsing SSE data:', error);
            this.showLoading(false);
        }
    };
    
    this.eventSource.onerror = (error) => {
        console.error('SSE connection error:', error);
        setTimeout(() => {
            if (this.autoRefreshCheckbox.checked) {
                this.startAutoRefresh();
            }
        }, 5000);
    };
    }
    
    stopAutoRefresh() {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
        // Hide loading when stopping auto-refresh
        this.showLoading(false);
    }
    showNoJobs(){
        this.noJobsMessage.classList.remove('d-none'); // show the alert
        return;
    }
    hideNoJobs() {
        this.noJobsMessage.classList.add('d-none');
    }
    showLoading(show){
        if(show){
            this.loadingIndicator.classList.remove('d-none');}
        else{
            this.loadingIndicator.classList.add('d-none');
        }
    }
}
document.addEventListener('DOMContentLoaded', () => {
    window.jobDashboard = new JobDashboard();
});