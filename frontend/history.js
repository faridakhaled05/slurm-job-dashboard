class JobHistory {
    constructor() {
        this.jobs = [];
        this.filteredJobs = [];
        this.initializeElements();
        this.bindEvents();
        
        this.startLiveUpdates();
        // Handle page visibility changes
        this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }

    
    handleVisibilityChange() {
        if (document.hidden) {
            // Page is hidden, pause updates
            console.log('Page hidden, pausing updates');
            if (this.historyEventSource) {
                this.historyEventSource.close();
            }
        } else {
            // Page is visible, resume updates
            console.log('Page visible, resuming updates');
            this.startLiveUpdates();
        }
    }
    
    initializeElements() {
        this.historyTableBody = document.getElementById('historyTableBody');
        this.noHistoryMessage = document.getElementById('noHistoryMessage');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.refreshHistoryBtn = document.getElementById('refreshHistoryBtn');
        
        // Filters
        this.dateRangeFilter = document.getElementById('filterDateRange');
        this.statusFilter = document.getElementById('filterStatus');
        this.userFilter = document.getElementById('filterUser');
        this.applyFiltersBtn = document.getElementById('applyFilters');
        this.clearFiltersBtn = document.getElementById('clearFilters');
        
        // Statistics
        this.totalJobsCount = document.getElementById('totalJobsCount');
        this.completedJobsCount = document.getElementById('completedJobsCount');
        this.failedJobsCount = document.getElementById('failedJobsCount');
        this.cancelledJobsCount = document.getElementById('cancelledJobsCount');
        this.successRate = document.getElementById('successRate');
    }

    bindEvents() {
        this.refreshHistoryBtn.addEventListener('click', () => {
            this.loadInitialHistory(); // Refresh from SlurmDBD
        });
        this.applyFiltersBtn.addEventListener('click', () => this.applyFilters());
        this.clearFiltersBtn.addEventListener('click', () => this.clearFilters());
        
        // Auto-apply filters when selections change
        this.dateRangeFilter.addEventListener('change', () => this.applyFilters());
        this.statusFilter.addEventListener('change', () => this.applyFilters());
        this.userFilter.addEventListener('input', () => this.applyFilters());
    }

    

    applyFilters() {
        const dateRange = this.dateRangeFilter.value;
        const status = this.statusFilter.value;
        const user = this.userFilter.value.toLowerCase();

        console.log('Applying filters:', { dateRange, status, user });
        console.log('Total jobs before filtering:', this.jobs.length);

        this.filteredJobs = this.jobs.filter(job => {
            // Date filter
            if (dateRange !== 'all') {
                const jobDate = new Date(job.submit_time);
                const cutoffDate = new Date();
                cutoffDate.setDate(cutoffDate.getDate() - parseInt(dateRange));
                if (jobDate < cutoffDate) return false;
            }

            // Status filter
            if (status && job.state.toLowerCase() !== status.toLowerCase()) return false;

            // User filter
            if (user && !job.user.toLowerCase().includes(user)) return false;

            return true;
        });

        console.log('Filtered jobs count:', this.filteredJobs.length);
        console.log('Sample filtered job:', this.filteredJobs[0] || 'No jobs after filtering');

        this.renderHistoryTable();
    }

    clearFilters() {
        this.dateRangeFilter.value = 'all';
        this.statusFilter.value = '';
        this.userFilter.value = '';
        this.applyFilters();
    }

    renderHistoryTable() {
        console.log('Rendering history table with', this.filteredJobs.length, 'jobs');
        
        if (this.filteredJobs.length === 0) {
            console.log('No filtered jobs, showing no history message');
            this.historyTableBody.innerHTML = '';
            this.showNoHistory();
            return;
        }

        this.hideNoHistory();
        const tableRows = this.filteredJobs.map(job => {
            const submitTime = this.formatTimestamp(job.submit_time);
            const endTime = this.formatTimestamp(job.end_time);
            const duration = this.calculateDuration(job.submit_time, job.end_time);
            
            console.log('Rendering job:', { id: job.job_id, name: job.name, state: job.state });

            return `
                <tr>
                    <td class="fw-bold text-center">${job.job_id}</td>
                    <td class="text-center">${job.name}</td>
                    <td class="text-center">${job.user}</td> 
                    <td class="text-center"><span class="badge status-${job.state.toLowerCase()}" >${job.state}</span></td>
                    <td class="text-center">${job.partition}</td>
                    <td class="text-center"><small class="text-muted">${submitTime}</small></td>
                    <td class="text-center"><small class="text-muted">${endTime}</small></td>
                    <td class="text-center"><small class="text-muted">${duration}</small></td>
                </tr>
            `;
        }).join('');
        
        console.log('Setting table HTML, length:', tableRows.length);
        this.historyTableBody.innerHTML = tableRows;
    }

    updateStatistics() {
        const total = this.jobs.length;
        const completed = this.jobs.filter(job => job.state.toLowerCase() === 'completed').length;
        const failed = this.jobs.filter(job => job.state.toLowerCase() === 'failed').length;
        const cancelled = this.jobs.filter(job => job.state.toLowerCase() === 'cancelled').length;
        const successRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        this.totalJobsCount.textContent = total;
        this.completedJobsCount.textContent = completed;
        this.failedJobsCount.textContent = failed;
        this.cancelledJobsCount.textContent = cancelled;
        this.successRate.textContent = `${successRate}%`;

        // Update card colors based on values
        this.updateCardColors();
    }

    updateCardColors() {
        // Update success rate color based on percentage
        const successRateElement = this.successRate;
        const rate = parseInt(successRateElement.textContent);
        
        if (rate >= 90) {
            successRateElement.className = 'card-title text-success';
        } else if (rate >= 70) {
            successRateElement.className = 'card-title text-warning';
        } else {
            successRateElement.className = 'card-title text-danger';
        }
    }

    formatTimestamp(timestamp) {
        if (!timestamp) return 'N/A';
        
        try {
            const date = new Date(timestamp);
            return date.toLocaleString('en-US', {
                timeZone: 'Africa/Cairo',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (error) {
            return 'N/A';
        }
    }

    calculateDuration(submitTime, endTime) {
        if (!submitTime || !endTime) return 'N/A';
        
        try {
            const submit = new Date(submitTime);
            const end = new Date(endTime);
            const diffMs = end - submit;
            
            if (diffMs <= 0) return 'N/A';
            
            const hours = Math.floor(diffMs / (1000 * 60 * 60));
            const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            
            if (hours > 0) {
                return `${hours}h ${minutes}m`;
            } else {
                return `${minutes}m`;
            }
        } catch (error) {
            return 'N/A';
        }
    }


    showLoading(show) {
        if (show) {
            this.loadingIndicator.classList.remove('d-none');
        } else {
            this.loadingIndicator.classList.add('d-none');
        }
    }

    showNoHistory() {
        this.noHistoryMessage.classList.remove('d-none');
    }

    hideNoHistory() {
        this.noHistoryMessage.classList.add('d-none');
    }

    // showError(message) {
    //     // Create a temporary error alert
    //     const errorAlert = document.createElement('div');
    //     errorAlert.className = 'alert alert-danger alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3';
    //     errorAlert.style.zIndex = '9999';
    //     errorAlert.innerHTML = `
    //         <i class="fas fa-exclamation-triangle me-2"></i>
    //         ${message}
    //         <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    //     `;
        
    //     document.body.appendChild(errorAlert);
        
    //     // Auto-remove after 5 seconds
    //     setTimeout(() => {
    //         if (errorAlert.parentNode) {
    //             errorAlert.remove();
    //         }
    //     }, 5000);
    // }

    // showUpdateNotification(message) {
    //     // Create a temporary success alert
    //     const updateAlert = document.createElement('div');
    //     updateAlert.className = 'alert alert-success alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3';
    //     updateAlert.style.zIndex = '9999';
    //     updateAlert.innerHTML = `
    //         <i class="fas fa-sync-alt me-2"></i>
    //         ${message}
    //         <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    //     `;
        
    //     document.body.appendChild(updateAlert);
        
    //     // Auto-remove after 3 seconds
    //     setTimeout(() => {
    //         if (updateAlert.parentNode) {
    //             updateAlert.remove();
    //         }
    //     }, 3000);
    // }
    
    startLiveUpdates() {
        // First, load initial data from SlurmDBD
        this.loadInitialHistory();
        
        // Then connect to SSE for live updates
        this.connectToSSE();
    }

    async loadInitialHistory() {
        try {
            console.log('Loading initial history from SlurmDBD...');
            this.showLoading(true);
            
            const response = await fetch('/api/jobs/history');
            const data = await response.json();
            
            if (data.success) {
                this.jobs = data.data || [];
                console.log(`Loaded ${this.jobs.length} jobs from SlurmDBD`);
                
                // Apply filters and update display
                this.applyFilters();
                this.updateStatistics();
                
                if (this.jobs.length > 0) {
                    this.showUpdateNotification(`${this.jobs.length} historical jobs loaded from SlurmDBD`);
                } else {
                    this.showNoHistory();
                }
            } else {
                console.error('Failed to load history:', data.error);
                this.showError(`Failed to load job history: ${data.error}`);
                this.showNoHistory();
            }
        } catch (error) {
            console.error('Error loading initial history:', error);
            this.showError('Network error connecting to SlurmDBD');
            this.showNoHistory();
        } finally {
            this.showLoading(false);
        }
    }

    connectToSSE() {
        // Close any existing connection
        if (this.historyEventSource) {
            this.historyEventSource.close();
        }
        
        console.log('Connecting to SSE stream for live updates...');
        
        // Use the same stream as dashboard
        this.historyEventSource = new EventSource('/api/jobs/stream');
        
        this.historyEventSource.onopen = () => {
            console.log('History SSE connection opened');
        };
        
        this.historyEventSource.onmessage = (event) => {
            console.log('History SSE message received:', event.data);
            
            try {
                const response = JSON.parse(event.data);
                
                if (response.success) {
                    // Use finished_jobs from the combined stream (SlurmDBD data)
                    const newFinishedJobs = response.finished_jobs || [];
                    console.log('Live update - finished jobs from SlurmDBD:', newFinishedJobs);
                    
                    // Update the jobs array with new data
                    this.jobs = newFinishedJobs;
                    
                    // Re-apply filters and update display
                    this.applyFilters();
                    this.updateStatistics();
                    
                    // Show notification for live updates
                    if (newFinishedJobs.length > 0) {
                        this.showUpdateNotification(`Live update: ${newFinishedJobs.length} jobs from SlurmDBD`);
                    }
                } else {
                
                    console.error('SSE stream error:', response.error);
                    this.showError(`SSE Error: ${response.error}`);
                }
            } catch (error) {
                console.error('Error parsing history SSE data:', error);
                this.showError('Error parsing live job data from SlurmDBD');
            }
        };
        
        this.historyEventSource.onerror = (error) => {
            console.error('History SSE connection error:', error);
            this.showError('Live update connection error - retrying in 5 seconds...');
            
            // Reconnect after 5 seconds
            setTimeout(() => {
                console.log('Reconnecting history SSE...');
                this.connectToSSE();
            }, 5000);
        };
    }

    // Cleanup method for proper resource management
    cleanup() {
        if (this.historyEventSource) {
            this.historyEventSource.close();
            this.historyEventSource = null;
        }
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.jobHistory = new JobHistory();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.jobHistory) {
        window.jobHistory.cleanup();
    }
});