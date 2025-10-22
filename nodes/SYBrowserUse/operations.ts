/**
 * Browser Use 操作实现
 * Browser Use Operations Implementation
 *
 * 包含所有浏览器自动化操作的具体实现
 * Contains concrete implementations of all browser automation operations
 */

import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { makeApiRequest } from './transport';

/**
 * 操作上下文接口
 * Operation context interface
 */
export interface OperationContext {
	baseUrl: string;
	credentials: any;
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

	const response = await makeApiRequest(
		context,
		'POST',
		`${config.baseUrl}/run-task`,
		config.credentials,
		config.connectionType,
		{
			task: instructions,
			save_browser_data: saveBrowserData,
		},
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
