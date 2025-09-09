import json
import subprocess
from typing import Dict, List, Optional
from datetime import datetime


class SlurmClient:
    def __init__(self):
        self.slurm_commands = {
            "squeue": "squeue",
            "sinfo": "sinfo",
            "sacct": "sacct",
            "scancel": "scancel",
            }
    
    def run_command(self, command: List[str]) -> Dict:
        try: 
            docker_command = ['docker', 'exec', 'slurmctld'] + command
            # print(f"Executing command: {docker_command}")
            
            result = subprocess.run(
                docker_command,
                capture_output=True,
                text=True,
                timeout=30
                )
            # print(f"Command result: returncode={result.returncode}, stdout='{result.stdout}', stderr='{result.stderr}'")
              
            if result.returncode == 0:
                return{
                    'success': True,
                    'data': result.stdout,
                    'error': None
                }
            else:
                return{
                    'success': False,
                    'data': None,
                    'error': result.stderr
                }
        except subprocess.TimeoutExpired:
            print("Command timed out")
            return{
                'success': False,
                'data': None,
                'error': 'Command timed out'
            }
        except Exception as e:
            print(f"Exception in run_command: {str(e)}")
            return{
                'success': False,
                'data': None,
                'error': str(e)
            }
    
    def get_jobs(self) -> List[Dict]:
        try:
            command = [self.slurm_commands['squeue'], "--json"]
            result = self.run_command(command)

            if result['success']:
                try:
                    jobs_data = json.loads(result['data'])
                    return self.parse_json_jobs(jobs_data)
                except json.JSONDecodeError as e:
                    print(f"Error parsing JSON output: {e}")
                    return []   
            else:
                print(f"Error executing command: {result['error']}")
                return []       

        except Exception as e:
            print(f"Error in get_jobs: {str(e)}")
            return []

    def get_nodes_info(self) -> List[Dict]:
        try:
            command = ["sinfo", "-h", "-N", "-o", "%N %T"]
            result = self.run_command(command)

            if result['success']:
                nodes = []
                for line in result['data'].strip().splitlines():
                    parts = line.split()
                    if len(parts) >= 2:
                        nodes.append({
                            'node': parts[0],
                            'state': parts[1]
                        })  
                return nodes

        except Exception as e:
            print(f"Error in get_available_nodes: {str(e)}")
            return None
    
    def get_cluster_info(self) -> Dict:
        nodes = self.get_nodes_info()
        total_nodes = len(nodes)
        available_nodes = sum(1 for n in nodes if n['state'].lower() in ('idle', 'mixed'))

        state_counts = {}
        for n in nodes:
            state = n["state"]
            state_counts[state] = state_counts.get(state, 0) + 1
        return {
            "total_nodes": total_nodes,
            "available_nodes": available_nodes,
            "state_counts": state_counts,
            "nodes": nodes
        }

    def get_job_history_from_slurmdbd(self) -> List[Dict]:
    # """Get the last 10 finished jobs (CANCELLED, COMPLETED, TIMEOUT, FAILED) from SlurmDBD"""
        try:
            command = [
                "sacct", 
                "--json",
                "--allusers",
                "--format=jobid,jobname,user,state,partition,submit,start,end,exitcode,nodelist,alloccpus"
            ]
            
            result = self.run_command(command)
            
            if result['success']:
                try:
                    jobs_data = json.loads(result['data'])
                    jobs = self.parse_sacct_jobs(jobs_data)
                    
                    # Filter jobs by terminal states
                    valid_states = {"CANCELLED", "COMPLETED", "TIMEOUT", "FAILED"}
                    filtered = [job for job in jobs if job.get("state") in valid_states]
                    
                    # Return only the last 10
                    return filtered[-10:] if len(filtered) > 10 else filtered
                    
                except json.JSONDecodeError as e:
                    print(f"Error parsing sacct JSON: {e}")
                    return []
            else:
                print(f"Error executing sacct: {result['error']}")
                return []
                
        except Exception as e:
            print(f"Error in get_job_history_from_slurmdbd: {str(e)}")
            return []

    def _extract_cpu_count(self, tres_data: Dict) -> int:
        """Extract CPU count from tres (trackable resources) data"""
        try:
            if not tres_data or 'allocated' not in tres_data:
                return 0
            
            for resource in tres_data['allocated']:
                if resource.get('type') == 'cpu':
                    return resource.get('count', 0)
            return 0
        except Exception as e:
            print(f"Error extracting CPU count: {e}")
            return 0

    def _extract_state(self, state_data) -> str:
        """Extract state string from state data"""
        try:
            if isinstance(state_data, dict):
                return state_data.get('current', 'Unknown')
            elif isinstance(state_data, str):
                return state_data
            else:
                return 'Unknown'
        except Exception as e:
            print(f"Error extracting state: {e}")
            return 'Unknown'

    def _extract_exit_code(self, exit_code_data) -> str:
        """Extract exit code string from exit code data"""
        try:
            if isinstance(exit_code_data, dict):
                status = exit_code_data.get('status', 'Unknown')
                return_code = exit_code_data.get('return_code', 'Unknown')
                return f"{status} ({return_code})"
            elif isinstance(exit_code_data, (int, str)):
                return str(exit_code_data)
            else:
                return 'Unknown'
        except Exception as e:
            print(f"Error extracting exit code: {e}")
            return 'Unknown'

    def parse_sacct_jobs(self, sacct_data: Dict) -> List[Dict]:
        """Parse sacct output from SlurmDBD"""
        try:
            jobs = []
            for job in sacct_data.get('jobs', []):
                # Filter out batch jobs (they're duplicates)
                if job.get('jobname') == 'batch':
                    continue
                
                # Extract user name, fallback to job name if user is null
                user_name = job.get('user', '')
                if not user_name or user_name == 'null':
                    job_name = job.get('name', '')
                    if '_' in job_name:
                        user_name = job_name.split('_')[0]
                    else:
                        user_name = "unknown"
                
                jobs.append({
                    'job_id': job.get('job_id'),
                    'name': job.get('name', 'Unknown'),
                    'state': self._extract_state(job.get('state', 'Unknown')),
                    'user': user_name,
                    'partition': job.get('partition', 'Unknown'),
                    'nodes': job.get('nodes', 'Unknown'),
                    'cpus': self._extract_cpu_count(job.get('tres', {})),
                    'memory': 'Unknown',  # sacct doesn't have memory_per_node
                    'time_limit': 'Unknown',  # sacct doesn't have time_limit
                    'submit_time': job.get('time', {}).get('submission'),  # time.submission
                    'start_time': job.get('time', {}).get('start'),        # time.start
                    'end_time': job.get('time', {}).get('end'),            # time.end
                    'exit_code': self._extract_exit_code(job.get('exit_code'))
                })
            return jobs
        except Exception as e:
            print(f"Error in parse_sacct_jobs: {str(e)}")
            return []

    def parse_json_jobs(self,jobs_data: Dict)->List[Dict]:
        try:
            jobs=[]
            for job in jobs_data.get('jobs', []):
                # Extract user name, fallback to job name if user is null
                user_name = job.get('user', '')
                if not user_name or user_name == 'null':
                    job_name = job.get('name', '')
                    if '_' in job_name:
                        user_name = job_name.split('_')[0]
                    else:
                        user_name = "unknown"
                
                memory=job.get('memory_per_node',"UNKNOWN")
                if memory and memory != "UNKNOWN":
                    memory=f"{memory}M"

                jobs.append({
                    'job_id': job.get('job_id'),
                    'name': job.get('name', 'Unknown'),
                    'state': job.get('job_state', 'Unknown'),
                    'user': user_name,
                    'partition': job.get('partition', 'Unknown'),
                    'nodes': job.get('nodes', 'Unknown'),
                    'state_reason':job.get('state_reason', ''),
                    'cpus': job.get('cpus', job.get('num_cpus', 0)),
                    'memory': memory or 'Unknown',
                    'time_limit': job.get('time_limit', 'Unknown'),
                    'submit_time': job.get('submit_time'),
                    'start_time': job.get('start_time'),
                    'end_time': job.get('end_time')
                })
            return jobs
        except Exception as e:
            print(f"Error in parse_json_jobs: {str(e)}")
            return []
            
    def cancel_job(self, job_id: int) -> bool:
        try:
            command = [self.slurm_commands['scancel'], str(job_id)]
            result = self.run_command(command)

            if result['success']:
                return True
            else:
                print(f"Error executing command: {result['error']}")
                return False

        except Exception as e:
            print(f"Error in cancel_job: {str(e)}")
            return False    
    
                