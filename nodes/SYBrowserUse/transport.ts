/**
 * Browser Use API 传输层
 * Transport layer for Browser Use API
 *
 * 包含连接配置、验证、请求封装和认证等功能
 * Contains connection configuration, validation, request wrapper, and authentication
 */

import type { IExecuteFunctions } from 'n8n-workflow';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';

/**
 * 连接配置接口
 * Connection configuration interface
 */
export interface ConnectionConfig {
	credentials: any;
	baseUrl: string;
	connectionType: string;
}

/**
 * 获取连接配置和凭据
 * Get connection configuration and credentials
 */
export async function getConnectionConfig(
	context: IExecuteFunctions,
): Promise<ConnectionConfig> {
	const connectionType = context.getNodeParameter('connectionType', 0) as string;
	let credentials;
	let baseUrl: string;

	if (connectionType === 'cloud') {
		// Cloud API 模式：使用官方云服务
		// Cloud API mode: Use official cloud service
		credentials = await context.getCredentials('browserUseCloudApi');

		if (!credentials.apiKey) {
			throw new NodeOperationError(
				context.getNode(),
				'API Key is required for Browser Use Cloud API',
			);
		}

		baseUrl = 'https://api.browser-use.com/api/v1';
	} else {
		// 本地桥接模式：连接到本地运行的 Python 服务
		// Local Bridge mode: Connect to locally running Python service
		credentials = await context.getCredentials('browserUseLocalBridgeApi');

		if (!credentials.url) {
			throw new NodeOperationError(
				context.getNode(),
				'URL is required for Browser Use Local Bridge',
			);
		}

		baseUrl = credentials.url as string;
		if (!baseUrl.endsWith('/api/v1')) {
			baseUrl = `${baseUrl}/api/v1`.replace(/\/+/g, '/');
		}
	}

	return { credentials, baseUrl, connectionType };
}

/**
 * 验证连接可用性
 * Validate connection availability
 */
export async function validateConnection(
	context: IExecuteFunctions,
	baseUrl: string,
	credentials: any,
	connectionType: string,
): Promise<void> {
	try {
		await context.helpers.httpRequest({
			method: 'GET',
			url: `${baseUrl}/ping`,
			headers: {
				Authorization: buildAuthorizationHeader(credentials, connectionType),
			},
			json: true,
		});
	} catch (error) {
		const errorMessage =
			connectionType === 'cloud'
				? `Failed to connect to Browser Use Cloud API: ${error.message}`
				: `Failed to connect to Browser Use Local Bridge at ${baseUrl}: ${error.message}`;
		throw new NodeApiError(context.getNode(), error, { message: errorMessage });
	}
}

/**
 * 构建认证头
 * Build authorization header
 */
export function buildAuthorizationHeader(
	credentials: any,
	connectionType: string,
): string | undefined {
	if (connectionType === 'cloud') {
		return `Bearer ${credentials.apiKey}`;
	}
	return credentials.token ? `Bearer ${credentials.token}` : undefined;
}

/**
 * 通用 API 请求方法
 * Generic API request method
 */
export async function makeApiRequest(
	context: IExecuteFunctions,
	method: 'GET' | 'POST' | 'PUT' | 'DELETE',
	url: string,
	credentials: any,
	connectionType: string,
	body?: any,
): Promise<any> {
	return await context.helpers.httpRequest({
		method,
		url,
		headers: {
			Authorization: buildAuthorizationHeader(credentials, connectionType),
			...(body && { 'Content-Type': 'application/json' }),
		},
		...(body && { body }),
		json: true,
	});
}
