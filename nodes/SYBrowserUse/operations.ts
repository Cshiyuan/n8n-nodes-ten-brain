/**
 * Browser Use 操作实现
 * Browser Use Operations Implementation
 *
 * 包含所有浏览器自动化操作的具体实现
 * Contains concrete implementations of all browser automation operations
 */

import type { IDataObject, IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { makeApiRequest } from './transport';

/**
 * 操作上下文接口
 * Operation context interface
 */
export interface OperationContext {
	baseUrl: string;
	credentials: IDataObject;
	connectionType: string;
}

/**
 * 执行 Run Task 操作
 * Execute Run Task operation
 */
export async function executeRunTask(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const instructions = context.getNodeParameter('instructions', itemIndex) as string;
	const saveBrowserData = context.getNodeParameter('saveBrowserData', itemIndex) as boolean;
	const useVision = context.getNodeParameter('useVision', itemIndex) as string;
	const headful = context.getNodeParameter('headful', itemIndex) as boolean;
	const useCustomChrome = context.getNodeParameter('useCustomChrome', itemIndex) as boolean;
	const aiProvider = context.getNodeParameter('aiProvider', itemIndex) as string;
	const outputModelSchemaParam = context.getNodeParameter('outputModelSchema', itemIndex) as string;

	// 获取 webhook 相关参数
	// Get webhook related parameters
	const useWebhookCallback = context.getNodeParameter('useWebhookCallback', itemIndex, false) as boolean;

	let outputModelSchema: string | undefined;

	const trimmedSchema = outputModelSchemaParam.trim();

	if (trimmedSchema.length > 0) {
		try {
			JSON.parse(trimmedSchema);
		} catch {
			throw new NodeOperationError(context.getNode(), 'Output Model Schema must be valid JSON', {
				itemIndex,
			});
		}
		outputModelSchema = trimmedSchema;
	}

	let aiProviderValue: string | undefined;

	if (aiProvider === 'custom') {
		const customAiProvider = context.getNodeParameter('customAiProvider', itemIndex) as string;
		const trimmedProvider = customAiProvider.trim();

		if (trimmedProvider.length === 0) {
			throw new NodeOperationError(context.getNode(), 'Custom AI Provider must not be empty', {
				itemIndex,
			});
		}

		aiProviderValue = trimmedProvider;
	} else if (aiProvider !== 'auto') {
		aiProviderValue = aiProvider;
	}

	const payload: IDataObject = {
		task: instructions,
		save_browser_data: saveBrowserData,
	};

	if (outputModelSchema !== undefined) {
		payload.output_model_schema = outputModelSchema;
	}

	if (aiProviderValue !== undefined) {
		payload.ai_provider = aiProviderValue;
	}

	if (useVision !== undefined) {
		payload.use_vision = useVision;
	}

	if (headful != undefined) {
		payload.headful = headful;
	}

	if (useCustomChrome != undefined) {
		payload.use_custom_chrome = useCustomChrome;
	}

	// 如果启用 webhook 回调，添加 webhook_url
	// If webhook callback is enabled, add webhook_url
	if (useWebhookCallback) {
		try {
			// 获取 resumeUrl (从 Wait 节点生成)
			// Get resumeUrl (generated from Wait node)
			const resumeUrl = context.getNodeParameter('resumeUrl', itemIndex) as string;

			if (resumeUrl && resumeUrl.trim() !== '') {
				// 解析并验证 resumeUrl
				// Parse and validate resumeUrl
				const cleanedUrl = resumeUrl.trim();

				// 基本URL验证
				// Basic URL validation
				if (!cleanedUrl.startsWith('http://') && !cleanedUrl.startsWith('https://')) {
					throw new NodeOperationError(
						context.getNode(),
						'Resume URL must start with http:// or https://',
						{ itemIndex }
					);
				}

				payload.webhook_url = cleanedUrl;

				// 可选: 添加 webhook 事件类型
				// Optional: add webhook event types
				payload.webhook_events = ['task.completed', 'task.failed'];

				context.logger.info(`Webhook callback enabled for task. Resume URL: ${cleanedUrl}`);
			} else {
				context.logger.warn('Use Webhook Callback is enabled but Resume URL is empty. Webhook will not be configured.');
			}
		} catch (error) {
			// 如果获取 resumeUrl 失败，记录警告但继续执行
			// If getting resumeUrl fails, log warning but continue execution
			context.logger.warn(`Failed to configure webhook callback: ${error.message}`);
		}
	}

	const response = await makeApiRequest(
		context,
		'POST',
		`${config.baseUrl}/run-task`,
		config.credentials,
		config.connectionType,
		payload,
	);

	// 返回结果，包含 webhook 配置元数据
	// Return result with webhook configuration metadata
	return {
		json: {
			...response,
			// 添加元数据
			// Add metadata
			_webhook_configured: useWebhookCallback && !!payload.webhook_url,
			_webhook_url: payload.webhook_url,
		},
		pairedItem: { item: itemIndex },
	};
}

/**
 * 执行 Get Task Status 操作
 * Execute Get Task Status operation
 */
export async function executeGetTaskStatus(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const taskId = context.getNodeParameter('taskId', itemIndex) as string;

	const response = await makeApiRequest(
		context,
		'GET',
		`${config.baseUrl}/task/${taskId}/status`,
		config.credentials,
		config.connectionType,
	);

	return { json: response };
}

/**
 * 执行 Stop Task 操作
 * Execute Stop Task operation
 */
export async function executeStopTask(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const taskId = context.getNodeParameter('taskId', itemIndex) as string;

	const response = await makeApiRequest(
		context,
		'PUT',
		`${config.baseUrl}/stop-task/${taskId}`,
		config.credentials,
		config.connectionType,
	);

	return { json: response };
}

/**
 * 执行 Get Task Media 操作
 * Execute Get Task Media operation
 */
export async function executeGetTaskMedia(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const taskId = context.getNodeParameter('taskId', itemIndex) as string;
	const mediaType = context.getNodeParameter('mediaType', itemIndex) as string;

	const response = await makeApiRequest(
		context,
		'GET',
		`${config.baseUrl}/task/${taskId}/media?type=${mediaType}`,
		config.credentials,
		config.connectionType,
	);

	return { json: response };
}

/**
 * 执行 Get Task 操作
 * Execute Get Task operation
 */
export async function executeGetTask(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const taskId = context.getNodeParameter('taskId', itemIndex) as string;

	const response = await makeApiRequest(
		context,
		'GET',
		`${config.baseUrl}/task/${taskId}`,
		config.credentials,
		config.connectionType,
	);

	return { json: response };
}

/**
 * 执行 Pause Task 操作
 * Execute Pause Task operation
 */
export async function executePauseTask(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const taskId = context.getNodeParameter('taskId', itemIndex) as string;

	const response = await makeApiRequest(
		context,
		'PUT',
		`${config.baseUrl}/pause-task/${taskId}`,
		config.credentials,
		config.connectionType,
	);

	return { json: response };
}

/**
 * 执行 Resume Task 操作
 * Execute Resume Task operation
 */
export async function executeResumeTask(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const taskId = context.getNodeParameter('taskId', itemIndex) as string;

	const response = await makeApiRequest(
		context,
		'PUT',
		`${config.baseUrl}/resume-task/${taskId}`,
		config.credentials,
		config.connectionType,
	);

	return { json: response };
}

/**
 * 执行 List Tasks 操作
 * Execute List Tasks operation
 */
export async function executeListTasks(
	context: IExecuteFunctions,
	itemIndex: number,
	config: OperationContext,
): Promise<INodeExecutionData> {
	const limit = context.getNodeParameter('limit', itemIndex) as number;

	const response = await makeApiRequest(
		context,
		'GET',
		`${config.baseUrl}/tasks?limit=${limit}`,
		config.credentials,
		config.connectionType,
	);

	return { json: response };
}
