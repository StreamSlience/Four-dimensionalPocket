// 智能字段生成器工具函数

import { v1 as uuidv1, v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import { 
  FieldGeneratorType, 
  FieldGeneratorConfig, 
  SmartFieldConfig,
  FieldGenerationResult,
  MessageProcessResult,
  ContentAnalysis
} from '@/types/smartFields';

// 全局计数器
const globalCounters: Record<string, number> = {};

// 转义正则表达式特殊字符
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 获取或初始化计数器
function getCounter(key: string, start: number = 1): number {
  if (!(key in globalCounters)) {
    globalCounters[key] = start;
  }
  return globalCounters[key];
}

// 递增计数器
function incrementCounter(key: string, step: number = 1): number {
  const current = getCounter(key);
  globalCounters[key] = current + step;
  return current;
}

// 生成随机数字
function generateRandomNumber(config: FieldGeneratorConfig['randomNumber']): string {
  if (!config) return '0';
  
  const { min, max, decimals = 0 } = config;
  const value = Math.random() * (max - min) + min;
  
  if (decimals > 0) {
    return value.toFixed(decimals);
  }
  return Math.floor(value).toString();
}

// 生成随机字符串
function generateRandomString(config: FieldGeneratorConfig['randomString']): string {
  if (!config) return '';
  
  const { length, charset, customChars, prefix = '', suffix = '' } = config;
  
  let chars = '';
  switch (charset) {
    case 'numeric':
      chars = '0123456789';
      break;
    case 'alphabetic':
      chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
      break;
    case 'alphanumeric':
      chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      break;
    case 'custom':
      chars = customChars || 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      break;
  }
  
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return prefix + result + suffix;
}

// 生成时间戳
function generateTimestamp(config: FieldGeneratorConfig['timestamp']): string {
  if (!config) return Date.now().toString();
  
  const { format, customFormat, offset = 0 } = config;
  const date = dayjs().add(offset, 'second');
  
  switch (format) {
    case 'unix':
      return date.unix().toString();
    case 'iso':
      return date.toISOString();
    case 'custom':
      return date.format(customFormat || 'YYYY-MM-DD HH:mm:ss');
    default:
      return date.toISOString();
  }
}

// 生成UUID
function generateUUID(config: FieldGeneratorConfig['uuid']): string {
  if (!config) return uuidv4();
  
  const { version, uppercase = false } = config;
  let uuid = version === 'v1' ? uuidv1() : uuidv4();
  
  return uppercase ? uuid.toUpperCase() : uuid;
}

// 生成IP地址
function generateIPAddress(config: FieldGeneratorConfig['ipAddress']): string {
  if (!config) {
    // 默认生成IPv4
    return `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`;
  }
  
  const { type, private: isPrivate = false } = config;
  
  if (type === 'ipv4') {
    if (isPrivate) {
      // 生成私有IP地址
      const ranges = [
        () => `10.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`,
        () => `172.${16 + Math.floor(Math.random() * 16)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`,
        () => `192.168.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`
      ];
      return ranges[Math.floor(Math.random() * ranges.length)]();
    } else {
      return `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`;
    }
  } else {
    // IPv6
    const segments = [];
    for (let i = 0; i < 8; i++) {
      segments.push(Math.floor(Math.random() * 65536).toString(16).padStart(4, '0'));
    }
    return segments.join(':');
  }
}

// 生成用户名
function generateUsername(config: FieldGeneratorConfig['username']): string {
  if (!config) return 'user' + Math.floor(Math.random() * 10000);
  
  const { pattern, prefix = '', suffix = '', length = 8 } = config;
  
  let username = '';
  
  switch (pattern) {
    case 'realistic':
      const firstNames = ['张', '李', '王', '刘', '陈', '杨', '赵', '黄', '周', '吴'];
      const lastNames = ['伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '军', '洋'];
      username = firstNames[Math.floor(Math.random() * firstNames.length)] + 
                lastNames[Math.floor(Math.random() * lastNames.length)] + 
                Math.floor(Math.random() * 1000);
      break;
    case 'simple':
      username = 'user' + Math.floor(Math.random() * 100000);
      break;
    case 'custom':
      username = generateRandomString({
        length,
        charset: 'alphanumeric',
        prefix: '',
        suffix: ''
      });
      break;
  }
  
  return prefix + username + suffix;
}

// 生成邮箱
function generateEmail(config: FieldGeneratorConfig['email']): string {
  if (!config) return 'user@example.com';
  
  const { domains, usernamePattern } = config;
  const domain = domains[Math.floor(Math.random() * domains.length)];
  
  let username = '';
  if (usernamePattern === 'realistic') {
    username = generateUsername({ pattern: 'realistic' }).toLowerCase().replace(/[^a-z0-9]/g, '');
  } else {
    username = generateRandomString({ length: 8, charset: 'alphanumeric' }).toLowerCase();
  }
  
  return `${username}@${domain}`;
}

// 生成手机号
function generatePhone(config: FieldGeneratorConfig['phone']): string {
  if (!config) return '13800138000';
  
  const { country, format } = config;
  
  switch (country) {
    case 'cn':
      const prefixes = ['130', '131', '132', '133', '134', '135', '136', '137', '138', '139', '150', '151', '152', '153', '155', '156', '157', '158', '159', '180', '181', '182', '183', '184', '185', '186', '187', '188', '189'];
      const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
      const suffix = Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
      return prefix + suffix;
    case 'us':
      return `+1${Math.floor(Math.random() * 900 + 100)}${Math.floor(Math.random() * 900 + 100)}${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
    case 'custom':
      if (format) {
        return format.replace(/#/g, () => Math.floor(Math.random() * 10).toString());
      }
      return '13800138000';
    default:
      return '13800138000';
  }
}

// 生成内容变体
function generateContentVariant(config: FieldGeneratorConfig['contentVariant'], messageIndex: number): string {
  if (!config) return '';
  
  const { baseContent, variationType, pattern } = config;
  
  switch (variationType) {
    case 'suffix':
      return baseContent + '_' + messageIndex;
    case 'prefix':
      return messageIndex + '_' + baseContent;
    case 'increment':
      return baseContent + (messageIndex + 1);
    case 'replace':
      if (pattern) {
        return baseContent.replace(new RegExp(pattern, 'g'), messageIndex.toString());
      }
      return baseContent + '_' + messageIndex;
    default:
      return baseContent + '_' + messageIndex;
  }
}

// 生成序列号
function generateSequence(config: FieldGeneratorConfig['sequence'], fieldId: string): string {
  if (!config) return '1';
  
  const { start, step, prefix = '', suffix = '', padLength = 0 } = config;
  const current = incrementCounter(fieldId, step);
  
  let sequence = current.toString();
  if (padLength > 0) {
    sequence = sequence.padStart(padLength, '0');
  }
  
  return prefix + sequence + suffix;
}

// 生成布尔值
function generateBoolean(config: FieldGeneratorConfig['boolean']): string {
  if (!config) return 'true';
  
  const { trueValue, falseValue, probability = 0.5 } = config;
  return Math.random() < probability ? trueValue : falseValue;
}

// 生成格式化日期
function generateDateFormat(config: FieldGeneratorConfig['dateFormat']): string {
  if (!config) return dayjs().format('YYYY-MM-DD');
  
  const { format, offset = 0 } = config;
  return dayjs().add(offset, 'day').format(format);
}

// 从自定义列表选择
function generateFromCustomList(config: FieldGeneratorConfig['customList'], fieldId: string): string {
  if (!config || !config.values.length) return '';
  
  const { values, random } = config;
  
  if (random) {
    return values[Math.floor(Math.random() * values.length)];
  } else {
    const index = getCounter(fieldId + '_list', 0) % values.length;
    incrementCounter(fieldId + '_list', 1);
    return values[index];
  }
}

// 主要的字段生成函数
export function generateFieldValue(
  field: SmartFieldConfig, 
  messageIndex: number = 0
): FieldGenerationResult {
  try {
    let value = '';
    
    switch (field.type) {
      case 'random_number':
        value = generateRandomNumber(field.config.randomNumber);
        break;
      case 'random_string':
        value = generateRandomString(field.config.randomString);
        break;
      case 'timestamp':
        value = generateTimestamp(field.config.timestamp);
        break;
      case 'uuid':
        value = generateUUID(field.config.uuid);
        break;
      case 'ip_address':
        value = generateIPAddress(field.config.ipAddress);
        break;
      case 'username':
        value = generateUsername(field.config.username);
        break;
      case 'email':
        value = generateEmail(field.config.email);
        break;
      case 'phone':
        value = generatePhone(field.config.phone);
        break;
      case 'content_variant':
        value = generateContentVariant(field.config.contentVariant, messageIndex);
        break;
      case 'sequence':
        value = generateSequence(field.config.sequence, field.id);
        break;
      case 'boolean':
        value = generateBoolean(field.config.boolean);
        break;
      case 'date_format':
        value = generateDateFormat(field.config.dateFormat);
        break;
      case 'custom_list':
        value = generateFromCustomList(field.config.customList, field.id);
        break;
      default:
        throw new Error(`不支持的字段类型: ${field.type}`);
    }
    
    return {
      placeholder: field.placeholder,
      value,
      success: true
    };
  } catch (error: any) {
    return {
      placeholder: field.placeholder,
      value: '',
      success: false,
      error: error.message
    };
  }
}

// 处理消息内容，替换所有占位符
export function processMessageWithSmartFields(
  message: string,
  fields: SmartFieldConfig[],
  messageIndex: number = 0
): MessageProcessResult {
  try {
    let processedMessage = message;
    const appliedFields: FieldGenerationResult[] = [];
    
    // 只处理启用的字段
    const enabledFields = fields.filter(field => field.enabled);
    
    for (const field of enabledFields) {
      const result = generateFieldValue(field, messageIndex);
      appliedFields.push(result);
      
      console.log('🎯 字段生成结果:', {
        fieldName: field.name,
        placeholder: result.placeholder,
        generatedValue: result.value,
        success: result.success,
        error: result.error
      });
      
      if (result.success) {
        // 支持多种占位符格式
        const patterns = [
          new RegExp(`\{\{${escapeRegExp(field.placeholder)}\}\}`, 'g'), // {{placeholder}}
          new RegExp(`\$\{${escapeRegExp(field.placeholder)}\}`, 'g'),   // ${placeholder}
          new RegExp(`\b${escapeRegExp(field.placeholder)}\b`, 'g')      // placeholder
        ];
        
        let replaced = false;
        for (const pattern of patterns) {
          if (pattern.test(processedMessage)) {
            const beforeReplace = processedMessage;
            processedMessage = processedMessage.replace(pattern, result.value);
            console.log('🔄 字段替换:', {
              pattern: pattern.source,
              placeholder: field.placeholder,
              value: result.value,
              beforeReplace,
              afterReplace: processedMessage,
              matched: beforeReplace !== processedMessage
            });
            replaced = true;
            break; // 找到匹配的模式后就停止
          }
        }
        
        if (!replaced) {
          console.warn('⚠️ 未找到匹配的占位符:', {
            placeholder: field.placeholder,
            message: processedMessage,
            patterns: patterns.map(p => p.source)
          });
        }
      }
    }
    
    return {
      originalMessage: message,
      processedMessage,
      appliedFields,
      success: true
    };
  } catch (error: any) {
    return {
      originalMessage: message,
      processedMessage: message,
      appliedFields: [],
      success: false,
      error: error.message
    };
  }
}

// 分析消息内容，提取占位符和建议字段
export function analyzeMessageContent(message: string): ContentAnalysis {
  const analysis: ContentAnalysis = {
    hasJson: false,
    jsonFields: [],
    placeholders: [],
    suggestedFields: []
  };
  
  try {
    // 检查是否为JSON
    const parsed = JSON.parse(message);
    analysis.hasJson = true;
    analysis.jsonFields = Object.keys(parsed);
  } catch {
    // 不是JSON，继续其他分析
  }
  
  // 提取占位符
  const placeholderPatterns = [
    /\{\{([^}]+)\}\}/g,  // {{placeholder}}
    /\$\{([^}]+)\}/g,   // ${placeholder}
  ];
  
  for (const pattern of placeholderPatterns) {
    let match;
    while ((match = pattern.exec(message)) !== null) {
      const placeholder = match[1].trim();
      if (!analysis.placeholders.includes(placeholder)) {
        analysis.placeholders.push(placeholder);
      }
    }
  }
  
  // 基于占位符名称建议字段类型
  for (const placeholder of analysis.placeholders) {
    const lowerPlaceholder = placeholder.toLowerCase();
    
    if (lowerPlaceholder.includes('id') || lowerPlaceholder.includes('uuid')) {
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'uuid',
        placeholder,
        enabled: true,
        config: { uuid: { version: 'v4' } }
      });
    } else if (lowerPlaceholder.includes('time') || lowerPlaceholder.includes('date')) {
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'timestamp',
        placeholder,
        enabled: true,
        config: { timestamp: { format: 'iso' } }
      });
    } else if (lowerPlaceholder.includes('user') || lowerPlaceholder.includes('name')) {
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'username',
        placeholder,
        enabled: true,
        config: { username: { pattern: 'realistic' } }
      });
    } else if (lowerPlaceholder.includes('email') || lowerPlaceholder.includes('mail')) {
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'email',
        placeholder,
        enabled: true,
        config: { email: { domains: ['example.com', 'test.com'], usernamePattern: 'realistic' } }
      });
    } else if (lowerPlaceholder.includes('phone') || lowerPlaceholder.includes('mobile')) {
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'phone',
        placeholder,
        enabled: true,
        config: { phone: { country: 'cn' } }
      });
    } else if (lowerPlaceholder.includes('ip') || lowerPlaceholder.includes('address')) {
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'ip_address',
        placeholder,
        enabled: true,
        config: { ipAddress: { type: 'ipv4' } }
      });
    } else if (lowerPlaceholder.includes('number') || lowerPlaceholder.includes('count')) {
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'random_number',
        placeholder,
        enabled: true,
        config: { randomNumber: { min: 1, max: 1000 } }
      });
    } else {
      // 默认建议随机字符串
      analysis.suggestedFields.push({
        name: placeholder,
        type: 'random_string',
        placeholder,
        enabled: true,
        config: { randomString: { length: 8, charset: 'alphanumeric' } }
      });
    }
  }
  
  return analysis;
}

// 重置全局计数器
export function resetGlobalCounters(): void {
  Object.keys(globalCounters).forEach(key => {
    delete globalCounters[key];
  });
}

// 获取字段类型的显示名称
export function getFieldTypeDisplayName(type: FieldGeneratorType): string {
  const typeNames: Record<FieldGeneratorType, string> = {
    'random_number': '随机数字',
    'random_string': '随机字符串',
    'timestamp': '时间戳',
    'uuid': 'UUID',
    'ip_address': 'IP地址',
    'username': '用户名',
    'email': '邮箱地址',
    'phone': '手机号',
    'content_variant': '内容变体',
    'sequence': '序列号',
    'boolean': '布尔值',
    'date_format': '格式化日期',
    'custom_list': '自定义列表'
  };
  
  return typeNames[type] || type;
}