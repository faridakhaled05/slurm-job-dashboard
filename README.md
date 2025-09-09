# Slurm Job Dashboard

A modern, responsive web dashboard for monitoring and managing Slurm job queues and cluster resources. This application provides real-time job monitoring, cluster status visualization, and job management capabilities through an intuitive web interface.

## 🚀 Features

### Real-time Job Monitoring
- **Live Job Queue**: View current running and pending jobs with real-time updates
- **Job Details**: Comprehensive job information including resource allocation, timing, and status
- **Pending Job Reasons**: Clear indication of why jobs are pending (Resources, Priority, Dependency, etc.)
- **Auto-refresh**: Configurable live updates every 2 seconds

### Cluster Status Overview
- **Node Status Cards**: Visual representation of cluster health
  - Total Nodes
  - Available Nodes  
  - Running Jobs
  - Pending Jobs
- **Cluster Information**: Detailed node states and resource availability

### Job Management
- **Job Cancellation**: Cancel running or pending jobs directly from the dashboard
- **Job History**: View recently completed jobs with execution details
- **Advanced Filtering**: Filter jobs by state, user, and partition

### User Experience
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Modern UI**: Clean, professional interface with Bootstrap 5
- **Real-time Notifications**: Toast notifications for user actions
- **Dark/Light Theme Support**: Customizable color schemes

## 🏗️ Architecture

### Backend (Flask API)
- **Framework**: Flask 2.3.3 with CORS support
- **Slurm Integration**: Direct communication with Slurm via Docker container
- **API Endpoints**: RESTful API for job and cluster data
- **Real-time Updates**: Server-Sent Events (SSE) for live data streaming

### Frontend (Vanilla JavaScript)
- **Framework**: Pure JavaScript with Bootstrap 5
- **Real-time Updates**: WebSocket-like functionality via SSE
- **Modular Design**: Separate modules for dashboard, history, and API communication
- **Responsive Layout**: Mobile-first design approach

### Key Components

```
slurm-dashboard-boot/
├── backend/
│   ├── app.py              # Flask application entry point
│   ├── routes.py           # API route definitions
│   ├── slurm_client.py     # Slurm command interface
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Main dashboard page
│   ├── history.html        # Job history page
│   ├── dashboard.js        # Main dashboard functionality
│   ├── history.js          # Job history functionality
│   ├── api.js              # API communication layer
│   └── styles.css          # Custom styling
├── job_generator.py        # Test job submission simulator
├── README.md               # Project documentation
└── venv/                   # Python virtual environment
```

## 🛠️ Installation & Setup

### Prerequisites
- Python 3.8+
- Docker (for Slurm container)
- Git

### 1. Clone the Repository
```bash
git clone <repository-url>
cd slurm-dashboard-boot
```

### 2. Set Up Python Environment
```bash
# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt
```

### 3. Configure Slurm Integration
The application expects a Slurm controller running in a Docker container named `slurmctld`. Ensure your Slurm setup is properly configured and accessible.

### 4. Start the Application
```bash
# From the project root directory
python backend/app.py
```

The dashboard will be available at `http://localhost:5000`

## 📖 Usage

### Dashboard Overview
1. **Cluster Status**: View real-time cluster health metrics at the top
2. **Job Queue**: Monitor current jobs in the main table
3. **Filters**: Use the filter bar to narrow down job listings
4. **Actions**: Click "Details" to view comprehensive job information
5. **Job Management**: Cancel jobs using the cancel button

### Job Details Modal
- **Basic Information**: Job ID, name, user, status, partition
- **Resource Allocation**: Nodes, CPUs, memory (for running jobs)
- **Pending Information**: Reason for pending and requested resources
- **Time Information**: Submit time, start time, end time, time limit

### Job History
- Access via "View Job History" button
- View recently completed jobs
- Filter by job state and user
- Detailed execution information

### Testing with Job Generator
1. **Generate Test Jobs**:
   ```bash
   python job_generator.py
   ```

2. **Monitor in Dashboard**:
   - Watch jobs appear in the queue
   - See pending reasons (Resources, Priority, etc.)
   - Monitor job progression from pending to running to completed

3. **Test Different Scenarios**:
   - Multiple users submitting jobs
   - Different partition requirements
   - Various resource demands
   - Job timeouts and completions

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the backend directory:
```env
FLASK_ENV=development
FLASK_DEBUG=True
SLURM_CONTAINER=slurmctld
```

### Customization
- **Styling**: Modify `frontend/styles.css` for custom themes
- **API Endpoints**: Extend `backend/routes.py` for additional functionality
- **Slurm Commands**: Customize `backend/slurm_client.py` for specific Slurm configurations

## 🐳 Docker Integration

The application communicates with Slurm through a Docker container. The project includes a complete Slurm cluster setup for testing and development.

### Slurm Cluster Setup

The dashboard expects a Slurm controller running in a Docker container named `slurmctld`. The cluster includes:

- **Slurm Controller**: Manages job scheduling and resource allocation
- **Compute Nodes**: Execute submitted jobs
- **Database**: Stores job history and accounting data

### Quick Start with Docker

1. **Start the Slurm cluster**:
   ```bash
   # The cluster should be running in a container named 'slurmctld'
   # This is typically set up as part of a larger Slurm Docker cluster
   docker ps | grep slurmctld
   ```

2. **Verify Slurm is accessible**:
   ```bash
   docker exec slurmctld sinfo
   docker exec slurmctld squeue
   ```

### Job Generator for Testing

The project includes `job_generator.py` for simulating job submissions and testing the dashboard:

```bash
# Run the job generator to create test jobs
python job_generator.py
```

**Job Generator Features**:
- **Random Job Creation**: Generates jobs with varying parameters
- **Multiple Users**: Simulates jobs from different users (user1, user2, user3, user4)
- **Different Partitions**: Creates jobs for 'short' and 'long' partitions
- **Realistic Workloads**: Includes CPU-intensive, memory-intensive, and I/O tasks
- **Time Limits**: Random time limits based on partition type
- **Resource Variation**: Random CPU and memory requirements

**Generated Job Types**:
- **Short Jobs** (2-30 minutes): NumPy operations, file compression, image processing
- **Long Jobs** (up to 2 hours): Large matrix operations, machine learning, stress testing

**Usage**:
```bash
# Generate 10 test jobs with random delays
python job_generator.py

# The script will:
# - Create realistic job scripts
# - Submit them via sbatch
# - Add random delays between submissions
# - Generate both completed and timeout scenarios
```

## 📊 API Endpoints

### Job Management
- `GET /api/jobs` - Get current job queue
- `POST /api/jobs/<job_id>/cancel` - Cancel a specific job
- `GET /api/jobs/history` - Get job history
- `GET /api/jobs/stream` - Real-time job updates (SSE)

### Cluster Information
- `GET /api/cluster_info` - Get cluster status and node information

## 🎨 Customization

### Styling
The dashboard uses a custom color scheme defined in `styles.css`:
- Primary: `#676F61` (Header background)
- Accent: `#FFD34E` (Yellow highlights)
- Status cards: Custom gradient backgrounds

### Adding New Features
1. **Backend**: Add new routes in `routes.py`
2. **Frontend**: Extend JavaScript modules in the `frontend/` directory
3. **Styling**: Update `styles.css` for new UI elements

## 🔍 Troubleshooting

### Common Issues

1. **Slurm Connection Failed**
   - Verify Docker container is running: `docker ps | grep slurmctld`
   - Check container name matches configuration
   - Ensure Slurm services are active

2. **Jobs Not Updating**
   - Check browser console for JavaScript errors
   - Verify API endpoints are responding
   - Check network connectivity

3. **Styling Issues**
   - Clear browser cache
   - Verify CSS file is loading correctly
   - Check for JavaScript errors

### Debug Mode
Enable debug mode by setting `FLASK_DEBUG=True` in your environment or `.env` file.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [Bootstrap](https://getbootstrap.com/) for the UI framework
- [Font Awesome](https://fontawesome.com/) for icons
- [Flask](https://flask.palletsprojects.com/) for the backend framework
- [Slurm](https://slurm.schedmd.com/) for the job scheduler

## 📞 Support

For support, please open an issue in the GitHub repository or contact the development team.

---

**Note**: This dashboard is designed to work with Slurm job schedulers. Ensure your Slurm installation is properly configured and accessible via Docker before using this application.
