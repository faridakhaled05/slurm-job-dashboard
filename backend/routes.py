import logging
from flask import request
import time
from flask import Blueprint, jsonify, Response
from slurm_client import SlurmClient  
import json

from datetime import datetime

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

api_bp = Blueprint('api', __name__)
slurm_client = SlurmClient()

@api_bp.route('/jobs', methods=['GET'])
def get_jobs():
    try:
        # Get current jobs from squeue
        jobs = slurm_client.get_jobs()
    
        
        return jsonify({
            "success": True,
            "data": jobs,
            "count": len(jobs)
        }), 200
    except Exception as e:
        logger.error(f"Error fetching jobs: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500
    
@api_bp.route('/cluster_info', methods=['GET'])
def get_cluster_info():
    try:
        nodes_info = slurm_client.get_cluster_info()
        if nodes_info is not None:
            logger.info(f"Fetched info for {len(nodes_info)} nodes")
            return jsonify({
                "success": True,
                "data": nodes_info,
                "count": len(nodes_info)
                }), 200
        else:
            logger.error("Failed to fetch nodes info")
            return jsonify({
                "success": False,
                "error": "Failed to fetch nodes info"
                }), 500
    except Exception as e:
        logger.error(f"Error fetching cluster info: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
            }), 500

@api_bp.route('/jobs/<job_id>/cancel', methods=['POST'])
def cancel_job(job_id):
    try:
        success = slurm_client.cancel_job(int(job_id))
        if success:
            logger.info(f"Cancelled job {job_id}")
            return jsonify({
                "success": True,
                "message": f"Job {job_id} cancelled successfully"
                }), 200
        else:
            logger.error(f"Failed to cancel job {job_id}")
            return jsonify({
                "success": False,
                "error": f"Failed to cancel job {job_id}"
                }), 500
    except Exception as e:
        logger.error(f"Error cancelling job {job_id}: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
            }), 500
    
@api_bp.route('/jobs/history', methods=['GET'])
def get_job_history():
    try:
        # Get historical jobs directly from SlurmDBD using sacct
        finished_jobs = slurm_client.get_job_history_from_slurmdbd()
        
        if not finished_jobs:
            return jsonify({
                "success": True,
                "data": [],
                "count": 0,
                "message": "No historical jobs found in SlurmDBD"
            })
        
        # Limit to 15 most recent jobs
        finished_jobs = finished_jobs[:15]
        
        return jsonify({
            "success": True,
            "data": finished_jobs,
            "count": len(finished_jobs),
            "source": "SlurmDBD"
        })
        
    except Exception as e:
        logger.error(f"Error fetching job history from SlurmDBD: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@api_bp.route('/jobs/stream', methods=['GET'])
def stream_jobs():
    def generate():
        while True:
            try:
                # Get current active jobs from squeue
                current_jobs = slurm_client.get_jobs()
                
                # Get finished jobs directly from SlurmDBD using sacct
                finished_jobs_data = slurm_client.get_job_history_from_slurmdbd()
                
                # Ensure finished_jobs_data is always a list
                if finished_jobs_data is None:
                    finished_jobs_data = []
                elif not isinstance(finished_jobs_data, list):
                    finished_jobs_data = []
                
                # Limit to 15 most recent jobs for performance
                if finished_jobs_data:
                    finished_jobs_data = finished_jobs_data[:15]
                
                data = {
                    "success": True,
                    "current_jobs": current_jobs or [],
                    "finished_jobs": finished_jobs_data,
                    "timestamp": datetime.utcnow().isoformat()
                }
                
                yield f"data: {json.dumps(data)}\n\n"
                time.sleep(2)
                
            except Exception as e:
                logger.error(f"Error in SSE stream: {str(e)}")
                # Send error data to client
                error_data = {
                    "success": False,
                    "error": str(e),
                    "current_jobs": [],
                    "finished_jobs": [],
                    "timestamp": datetime.utcnow().isoformat()
                }
                yield f"data: {json.dumps(error_data)}\n\n"
                time.sleep(5)
                
    return Response(
        generate(), 
        mimetype='text/event-stream',
        headers={
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Cache-Control'
        }
    )