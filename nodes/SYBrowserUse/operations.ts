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

	const response = await makeApiRequest(
		context,
		'POST',
		`${config.baseUrl}/run-task`,
		config.credentials,
		config.connectionType,
		payload,
	);

	return { json: response };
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
