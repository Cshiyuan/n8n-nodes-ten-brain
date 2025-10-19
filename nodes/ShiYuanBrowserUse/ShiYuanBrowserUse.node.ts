// 导入 n8n 工作流相关的类型和类
// Import n8n workflow related types and classes
import type { IExecuteFunctions } from 'n8n-workflow';
import {
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	NodeApiError,
	NodeOperationError,
} from 'n8n-workflow';

/**
 * ShiYuanBrowserUse 节点类
 * 用于通过 AI 自动化浏览器交互，支持 Cloud API 和本地桥接两种连接方式
 *
 * ShiYuanBrowserUse Node Class
 * Used for automating browser interactions with AI, supports both Cloud API and Local Bridge connection methods
 */
export class ShiYuanBrowserUse implements INodeType {
	// 节点描述配置
	// Node description configuration
	description: INodeTypeDescription = {
		displayName: 'ShiYuanBrowserUse',
		name: 'shiYuanBrowserUse',
		icon: 'file:../../icons/browseruse.svg',
		group: ['transform'], // 节点分组 / Node group
		version: 1,
		description: 'Automate browser interactions using AI',
		defaults: {
			name: 'Browser Use',
		},
		inputs: ['main'], // 输入端点 / Input endpoints
		outputs: ['main'], // 输出端点 / Output endpoints
		usableAsTool: true, // 可作为工具使用 / Can be used as a tool
		// 凭据配置：根据连接类型显示不同的凭据
		// Credentials configuration: Display different credentials based on connection type
		credentials: [
			// Cloud API 凭据配置（仅在选择 Cloud 连接时显示）
			// Cloud API credentials (only shown when Cloud connection is selected)
			{
				name: 'browserUseCloudApi',
				required: true,
				displayOptions: {
					show: {
						connectionType: ['cloud'],
					},
				},
			},
			// 本地桥接凭据配置（仅在选择 Local 连接时显示）
			// Local Bridge credentials (only shown when Local connection is selected)
			{
				name: 'browserUseLocalBridgeApi',
				required: true,
				displayOptions: {
					show: {
						connectionType: ['local'],
					},
				},
			},
		],
		// 节点属性配置
		// Node properties configuration
		properties: [
			// 连接类型选择器：Cloud API 或本地桥接
			// Connection Type selector: Cloud API or Local Bridge
			{
				displayName: 'Connection Type',
				name: 'connectionType',
				type: 'options',
				options: [
					{
						name: 'Cloud API',
						value: 'cloud',
						description: 'Connect to Browser Use Cloud API (simplest setup)',
					},
					{
						name: 'Local Bridge',
						value: 'local',
						description:
							'Connect to locally running Browser Use bridge (requires additional setup)',
					},
				],
				default: 'cloud',
				description: 'Choose how to connect to Browser Use',
			},

			// 本地桥接设置提示（仅在选择 Local 连接时显示）
			// Local Bridge setup notice (only shown when Local connection is selected)
			{
				displayName: 'Local Bridge Setup Required',
				name: 'localBridgeNotice',
				type: 'notice',
				default:
					'The Local Bridge option requires setting up a Python service separately. Please refer to the documentation for installation instructions.',
				displayOptions: {
					show: {
						connectionType: ['local'],
					},
				},
			},

			// 操作选择器：定义所有可用的浏览器自动化操作
			// Operation selector: Define all available browser automation operations
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Get Task',
						value: 'getTask',
					},
					{
						name: 'Get Task Media',
						value: 'getTaskMedia',
					},
					{
						name: 'Get Task Status',
						value: 'getTaskStatus',
					},
					{
						name: 'List Tasks',
						value: 'listTasks',
					},
					{
						name: 'Pause Task',
						value: 'pauseTask',
					},
					{
						name: 'Resume Task',
						value: 'resumeTask',
					},
					{
						name: 'Run Task',
						value: 'runTask',
					},
					{
						name: 'Stop Task',
						value: 'stopTask',
					},
				],
				default: 'runTask',
			},

			// 任务指令参数（用于 Run Task 操作）
			// Task instruction parameter (for Run Task operation)
			{
				displayName: 'Instructions',
				name: 'instructions',
				type: 'string',
				typeOptions: {
					rows: 5,
				},
				default: '',
				placeholder: 'e.g., Go to google.com and search for "n8n automation"',
				displayOptions: {
					show: {
						operation: ['runTask'],
					},
				},
				description: 'Natural language instructions for the browser automation',
				required: true,
			},

			// 保存浏览器数据选项（用于 Run Task 操作）
			// Save browser data option (for Run Task operation)
			{
				displayName: 'Save Browser Data',
				name: 'saveBrowserData',
				type: 'boolean',
				default: false,
				displayOptions: {
					show: {
						operation: ['runTask'],
					},
				},
				description:
					'Whether to save browser cookies and other data. Cookies are safely encrypted before storing in the database.',
			},

			// 任务 ID 参数（用于需要指定任务的操作）
			// Task ID parameter (for operations that require specifying a task)
			{
				displayName: 'Task ID',
				name: 'taskId',
				type: 'string',
				default: '',
				displayOptions: {
					show: {
						operation: [
							'getTaskStatus',
							'stopTask',
							'getTaskMedia',
							'getTask',
							'pauseTask',
							'resumeTask',
						],
					},
				},
				description: 'ID of the task to interact with',
				required: true,
			},

			// 媒体类型参数（用于 Get Task Media 操作）
			// Media type parameter (for Get Task Media operation)
			{
				displayName: 'Media Type',
				name: 'mediaType',
				type: 'options',
				options: [
					{ name: 'Screenshot', value: 'screenshot' },
					{ name: 'Video', value: 'video' },
					{ name: 'PDF', value: 'pdf' },
				],
				default: 'screenshot',
				displayOptions: {
					show: {
						operation: ['getTaskMedia'],
					},
				},
				description: 'Type of media to retrieve from the task',
			},

			// 限制数量参数（用于 List Tasks 操作）
			// Limit parameter (for List Tasks operation)
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 40,
				},
				default: 20,
				displayOptions: {
					show: {
						operation: ['listTasks'],
					},
				},
				description: 'Max number of results to return',
			},
		],
	};

	/**
	 * 执行节点的主方法
	 * Main execution method of the node
	 */
	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		// 获取输入数据
		// Get input data
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		// 获取用户选择的操作和连接类型
		// Get user selected operation and connection type
		const operation = this.getNodeParameter('operation', 0) as string;
		const connectionType = this.getNodeParameter('connectionType', 0) as string;

		// === 凭据验证和配置部分 ===
		// === Credentials validation and configuration section ===
		let credentials;
		let baseUrl: string;

		// 根据连接类型获取和验证凭据
		// Get and validate credentials based on connection type
		if (connectionType === 'cloud') {
			// Cloud API 模式：使用官方云服务
			// Cloud API mode: Use official cloud service
			credentials = await this.getCredentials('browserUseCloudApi');

			if (!credentials.apiKey) {
				throw new NodeOperationError(
					this.getNode(),
					'API Key is required for Browser Use Cloud API',
				);
			}

			baseUrl = 'https://api.browser-use.com/api/v1';
		} else {
			// 本地桥接模式：连接到本地运行的 Python 服务
			// Local Bridge mode: Connect to locally running Python service
			credentials = await this.getCredentials('browserUseLocalBridgeApi');

			if (!credentials.url) {
				throw new NodeOperationError(
					this.getNode(),
					'URL is required for Browser Use Local Bridge',
				);
			}

			baseUrl = credentials.url as string;
			if (!baseUrl.endsWith('/api/v1')) {
				baseUrl = `${baseUrl}/api/v1`.replace(/\/+/g, '/');
			}
			// 构建基础 URL，确保以 /api/v1 结尾
			// Build base URL, ensure it ends with /api/v1
		}

		// 验证连接：发送 ping 请求确认服务可用性
		// Validate connection: Send ping request to confirm service availability
		try {
			await this.helpers.httpRequest({
				method: 'GET',
				url: `${baseUrl}/ping`,
				headers: {
					Authorization:
						connectionType === 'cloud'
							? `Bearer ${credentials.apiKey}`
							: credentials.token
								? `Bearer ${credentials.token}`
								: undefined,
				},
				json: true,
			});
		} catch (error) {
			const errorMessage =
				connectionType === 'cloud'
					? `Failed to connect to Browser Use Cloud API: ${error.message}`
					: `Failed to connect to Browser Use Local Bridge at ${baseUrl}: ${error.message}`;
			throw new NodeApiError(this.getNode(), error, { message: errorMessage });
		}

		// === 操作执行部分：遍历所有输入项并执行相应操作 ===
		// === Operation execution section: Iterate through all input items and execute corresponding operations ===
		try {
			for (let i = 0; i < items.length; i++) {
				try {
					if (operation === 'runTask') {
						// 操作 1: Run Task - 执行浏览器自动化任务
						// Operation 1: Run Task - Execute browser automation task
						const instructions = this.getNodeParameter('instructions', i) as string;
						const saveBrowserData = this.getNodeParameter('saveBrowserData', i) as boolean;

						// 调用 Browser Use API 创建并执行新的浏览器自动化任务
						// Call Browser Use API to create and execute a new browser automation task
						const response = await this.helpers.httpRequest({
							method: 'POST',
							url: `${baseUrl}/run-task`,
							headers: {
								Authorization:
									connectionType === 'cloud'
										? `Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
								'Content-Type': 'application/json',
							},
							body: {
								task: instructions,
								save_browser_data: saveBrowserData,
							},
							json: true,
						});

						returnData.push({
							json: response,
						});
					} else if (operation === 'getTaskStatus') {
						const taskId = this.getNodeParameter('taskId', i) as string;

						const response = await this.helpers.httpRequest({
							method: 'GET',
							url: `${baseUrl}/task/${taskId}/status`,
							headers: {
								Authorization:
									connectionType === 'cloud'
										? `Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
							},
							json: true,
						});

						returnData.push({
							json: response,
							// 操作 3: Stop Task - 停止正在执行的任务
							// Operation 3: Stop Task - Stop a running task
						});
					} else if (operation === 'stopTask') {
						const taskId = this.getNodeParameter('taskId', i) as string;

						const response = await this.helpers.httpRequest({
							method: 'PUT',
							url: `${baseUrl}/stop-task/${taskId}`,
							headers: {
								Authorization:
									connectionType === 'cloud'
										? `Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
							},
							json: true,
						});

						returnData.push({
							json: response,
						});
						// 操作 4: Get Task Media - 获取任务生成的媒体文件（截图/视频/PDF）
						// Operation 4: Get Task Media - Get media files generated by the task (screenshot/video/PDF)
					} else if (operation === 'getTaskMedia') {
						const taskId = this.getNodeParameter('taskId', i) as string;
						const mediaType = this.getNodeParameter('mediaType', i) as string;

						const response = await this.helpers.httpRequest({
							method: 'GET',
							url: `${baseUrl}/task/${taskId}/media?type=${mediaType}`,
							headers: {
								Authorization:
									connectionType === 'cloud'
										? `Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
							},
							json: true,
						});

						returnData.push({
							json: response,
						});
					} else if (operation === 'getTask') {
						const taskId = this.getNodeParameter('taskId', i) as string;
						// 操作 5: Get Task - 获取任务的完整信息
						// Operation 5: Get Task - Get complete task information

						const response = await this.helpers.httpRequest({
							method: 'GET',
							url: `${baseUrl}/task/${taskId}`,
							headers: {
								Authorization:
									connectionType === 'cloud'
										? `Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
							},
							json: true,
						});

						returnData.push({
							json: response,
						});
					} else if (operation === 'pauseTask') {
						const taskId = this.getNodeParameter('taskId', i) as string;

						// 操作 6: Pause Task - 暂停正在执行的任务
						// Operation 6: Pause Task - Pause a running task
						const response = await this.helpers.httpRequest({
							method: 'PUT',
							url: `${baseUrl}/pause-task/${taskId}`,
							headers: {
								Authorization:
									connectionType === 'cloud'
										? `Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
							},
							json: true,
						});

						returnData.push({
							json: response,
						});
					} else if (operation === 'resumeTask') {
						const taskId = this.getNodeParameter('taskId', i) as string;

						const response = await this.helpers.httpRequest({
							// 操作 7: Resume Task - 恢复已暂停的任务
							// Operation 7: Resume Task - Resume a paused task
							method: 'PUT',
							url: `${baseUrl}/resume-task/${taskId}`,
							headers: {
								Authorization:
									connectionType === 'cloud'
										? `Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
							},
							json: true,
						});

						returnData.push({
							json: response,
						});
					} else if (operation === 'listTasks') {
						const limit = this.getNodeParameter('limit', i) as number;

						// Build query parameters
						// 错误处理：如果启用了"失败时继续"，则记录错误并继续处理下一项
						// Error handling: If "continue on fail" is enabled, log the error and continue with next item
						const queryString = `limit=${limit}`;
						// 操作 8: List Tasks - 获取任务列表
						// Operation 8: List Tasks - Get list of tasks

						const response = await this.helpers.httpRequest({
							method: 'GET',
							url: `${baseUrl}/tasks?${queryString}`,
							headers: {
								// 调用 API 获取任务列表，支持分页
								// Call API to get task list with pagination support
								Authorization:
									connectionType === 'cloud'
										? // 顶层错误处理：捕获凭据验证或其他初始化错误
											// Top-level error handling: Catch credential validation or other initialization errors
											`Bearer ${credentials.apiKey}`
										: credentials.token
											? `Bearer ${credentials.token}`
											: undefined,
							},
							json: true,
						});

						returnData.push({
							json: response,
						});
					}
				} catch (error) {
					if (this.continueOnFail()) {
						returnData.push({ json: { error: error.message } });
						continue;
					}
					throw error;
				}
			}
		} catch (error) {
			if (this.continueOnFail()) {
				return [[{ json: { error: error.message } }]];
			}
			throw error;
		}

		return [returnData];
	}
}
