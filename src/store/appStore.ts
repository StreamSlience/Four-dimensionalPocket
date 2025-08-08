import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface KafkaConfig {
  id: string;
  name: string;
  brokers: string;
  topic: string;
  key?: string;
  description?: string;
  defaultTopic?: string;
  username?: string;
  password?: string;
  saslMechanism?: 'plain' | 'scram-sha-256' | 'scram-sha-512';
  ssl?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageTemplate {
  id: string;
  name: string;
  content: string;
  description?: string;
  variables?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageHistory {
  id: string;
  topic: string;
  key?: string;
  content: string;
  status: 'success' | 'failed' | 'pending';
  error?: string;
  timestamp: Date;
  configId?: string;
  configName?: string;
  templateId?: string;
}

interface AppState {
  // Kafka configuration management
  kafkaConfigs: KafkaConfig[];
  addConfig: (config: Omit<KafkaConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateConfig: (id: string, config: Partial<KafkaConfig>) => void;
  deleteConfig: (id: string) => void;
  addKafkaConfig: (config: Omit<KafkaConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateKafkaConfig: (id: string, config: Partial<KafkaConfig>) => void;
  deleteKafkaConfig: (id: string) => void;
  getConfig: (id: string) => KafkaConfig | undefined;

  // 消息模板管理
  templates: MessageTemplate[];
  messageTemplates: MessageTemplate[]; // 直接暴露为状态属性
  addTemplate: (template: Omit<MessageTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateTemplate: (id: string, template: Partial<MessageTemplate>) => void;
  deleteTemplate: (id: string) => void;
  getTemplate: (id: string) => MessageTemplate | undefined;
  
  // 别名方法 - 为了兼容不同页面的使用
  addMessageTemplate: (template: Omit<MessageTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateMessageTemplate: (id: string, template: Partial<MessageTemplate>) => void;
  deleteMessageTemplate: (id: string) => void;

  // 消息历史管理
  messageHistory: MessageHistory[];
  addMessageHistory: (message: Omit<MessageHistory, 'id'>) => void;
  addBatchMessageHistory: (messages: Omit<MessageHistory, 'id'>[]) => void;
  clearMessageHistory: () => void;
  deleteMessageHistory: (id: string) => void;
  getMessageHistory: (limit?: number) => MessageHistory[];

  // 当前选中的配置和模板
  currentConfigId: string | null;
  currentTemplateId: string | null;
  currentConfig: string | null; // 直接暴露为状态属性
  currentTemplate: string | null; // 直接暴露为状态属性
  setCurrentConfig: (id: string | null) => void;
  setCurrentTemplate: (id: string | null) => void;
}

// 不再使用任何硬编码的初始数据

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // 初始状态 - 空数组，由onRehydrateStorage处理初始数据
      kafkaConfigs: [],
      templates: [],
      messageTemplates: [], // 直接同步templates
      messageHistory: [],
      currentConfigId: null,
      currentTemplateId: null,
      currentConfig: null, // 直接暴露
      currentTemplate: null, // 直接暴露

      // 配置管理
      addConfig: (config) => {
        const newConfig: KafkaConfig = {
          ...config,
          id: Date.now().toString(),
          createdAt: new Date(),
          updatedAt: new Date()
        };
        set(state => ({
          kafkaConfigs: [...state.kafkaConfigs, newConfig]
        }));
      },

      updateConfig: (id, configUpdate) => {
        set(state => ({
          kafkaConfigs: state.kafkaConfigs.map(config =>
            config.id === id
              ? { ...config, ...configUpdate, updatedAt: new Date() }
              : config
          )
        }));
      },

      deleteConfig: (id) => {
        set(state => ({
          kafkaConfigs: state.kafkaConfigs.filter(config => config.id !== id),
          currentConfigId: state.currentConfigId === id ? null : state.currentConfigId
        }));
      },

      // Alias methods for Kafka configuration management
       addKafkaConfig: (config) => {
         const newConfig: KafkaConfig = {
           ...config,
           id: Date.now().toString(),
           createdAt: new Date(),
           updatedAt: new Date()
         };
         set(state => ({
           kafkaConfigs: [...state.kafkaConfigs, newConfig]
         }));
       },

       updateKafkaConfig: (id, configUpdate) => {
         set(state => ({
           kafkaConfigs: state.kafkaConfigs.map(config =>
             config.id === id
               ? { ...config, ...configUpdate, updatedAt: new Date() }
               : config
           )
         }));
       },

       deleteKafkaConfig: (id) => {
         set(state => ({
           kafkaConfigs: state.kafkaConfigs.filter(config => config.id !== id),
           currentConfigId: state.currentConfigId === id ? null : state.currentConfigId
         }));
       },

      getConfig: (id) => {
         return get().kafkaConfigs.find(config => config.id === id);
       },

      // 模板管理
      addTemplate: (template) => {
        const newTemplate: MessageTemplate = {
          ...template,
          id: Date.now().toString(),
          createdAt: new Date(),
          updatedAt: new Date()
        };
        set(state => {
          const newTemplates = [...state.templates, newTemplate];
          return {
            templates: newTemplates,
            messageTemplates: newTemplates
          };
        });
      },

      updateTemplate: (id, templateUpdate) => {
        set(state => {
          const updatedTemplates = state.templates.map(template =>
            template.id === id
              ? { ...template, ...templateUpdate, updatedAt: new Date() }
              : template
          );
          return {
            templates: updatedTemplates,
            messageTemplates: updatedTemplates
          };
        });
      },

      deleteTemplate: (id) => {
        set(state => {
          const filteredTemplates = state.templates.filter(template => template.id !== id);
          return {
            templates: filteredTemplates,
            messageTemplates: filteredTemplates,
            currentTemplateId: state.currentTemplateId === id ? null : state.currentTemplateId,
            currentTemplate: state.currentTemplateId === id ? null : state.currentTemplate
          };
        });
      },

      getTemplate: (id) => {
        return get().templates.find(template => template.id === id);
      },

      // 别名方法实现
      addMessageTemplate: (template) => {
        const newTemplate: MessageTemplate = {
          ...template,
          id: Date.now().toString(),
          createdAt: new Date(),
          updatedAt: new Date()
        };
        set(state => {
          const newTemplates = [...state.templates, newTemplate];
          return {
            templates: newTemplates,
            messageTemplates: newTemplates
          };
        });
      },

      updateMessageTemplate: (id, templateUpdate) => {
        set(state => {
          const updatedTemplates = state.templates.map(template =>
            template.id === id
              ? { ...template, ...templateUpdate, updatedAt: new Date() }
              : template
          );
          return {
            templates: updatedTemplates,
            messageTemplates: updatedTemplates
          };
        });
      },

      deleteMessageTemplate: (id) => {
        set(state => {
          const filteredTemplates = state.templates.filter(template => template.id !== id);
          return {
            templates: filteredTemplates,
            messageTemplates: filteredTemplates,
            currentTemplateId: state.currentTemplateId === id ? null : state.currentTemplateId,
            currentTemplate: state.currentTemplateId === id ? null : state.currentTemplate
          };
        });
      },

      // 消息历史管理
      addMessageHistory: (message) => {
        const newMessage: MessageHistory = {
          ...message,
          id: Date.now().toString()
        };
        set(state => ({
          messageHistory: [newMessage, ...state.messageHistory]
        }));
      },

      addBatchMessageHistory: (messages) => {
        const newMessages: MessageHistory[] = messages.map((message, index) => ({
          ...message,
          id: (Date.now() + index).toString()
        }));
        set(state => ({
          messageHistory: [...newMessages, ...state.messageHistory]
        }));
      },

      clearMessageHistory: () => {
        set({ messageHistory: [] });
      },

      deleteMessageHistory: (id) => {
        set(state => ({
          messageHistory: state.messageHistory.filter(message => message.id !== id)
        }));
      },

      getMessageHistory: (limit = 100) => {
        return get().messageHistory.slice(0, limit);
      },

      // 当前选中项管理
      setCurrentConfig: (id) => {
        set({ 
          currentConfigId: id,
          currentConfig: id 
        });
      },

      setCurrentTemplate: (id) => {
        set({ 
          currentTemplateId: id,
          currentTemplate: id 
        });
      },

      // 注意：messageTemplates、currentConfig、currentTemplate 现在直接作为状态属性暴露
    }),
    {
      name: 'app-storage',
      partialize: (state) => ({
        kafkaConfigs: state.kafkaConfigs,
        templates: state.templates,
        messageHistory: state.messageHistory,
        currentConfigId: state.currentConfigId,
        currentTemplateId: state.currentTemplateId
      }),
      onRehydrateStorage: () => (state) => {
        // 确保messageTemplates与templates保持同步
        if (state) {
          state.messageTemplates = state.templates;
        }
      }
    }
  )
);