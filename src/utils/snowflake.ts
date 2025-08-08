/**
 * 雪花算法生成唯一ID
 * 基于用户提供的C语言实现，使用秒级时间戳(28bit)和微秒时间戳(20bit)
 */
class SnowflakeIdGenerator {
  private clusterId: number;
  private processId: number;
  private variable: number;

  constructor(clusterId: number = 1, processId: number = 1, variable: number = 1) {
    // 限制参数范围
    this.clusterId = clusterId & 0x3f; // 6 bits
    this.processId = processId & 0x3f; // 6 bits  
    this.variable = variable & 0xf;    // 4 bits
  }

  /**
   * 获取雪花算法ID - 基于用户提供的C语言实现
   * 返回: 秒级时间戳(28bit) + 微秒时间戳(20bit) + cluster_id(6bit) + process_id(6bit) + variable(4bit)
   */
  private getSnowflake(): bigint {
    // 获取当前时间
    const now = new Date();
    const timeInMs = now.getTime();
    
    // 计算秒级时间戳(28bit) - 从1648742400开始计算(2022-03-31 16:00:00 UTC)
    const epochStart = 1648742400; // 对应C代码中的1648742400
    const second = Math.floor(timeInMs / 1000) - epochStart;
    const secondMasked = (BigInt(second) & 0x7fffffffn) << 36n; // 28bit左移36位
    
    // 计算微秒时间戳(20bit)
    const microsecond = (timeInMs % 1000) * 1000; // 转换为微秒
    const microsecondMasked = (BigInt(microsecond) & 0xfffffn) << 16n; // 20bit左移16位
    
    // 组合最终结果: second + microsecond + cluster_id + process_id + variable
    const result = secondMasked + 
                   microsecondMasked + 
                   (BigInt(this.clusterId & 0x3f) << 10n) + 
                   (BigInt(this.processId & 0x3f) << 4n) + 
                   BigInt(this.variable & 0xf);
    
    return result;
  }

  /**
   * 生成下一个ID
   */
  nextId(): string {
    // 每次调用时增加variable以确保唯一性
    this.variable = (this.variable + 1) & 0xf;
    return this.getSnowflake().toString();
  }
}

// 创建全局实例
const snowflakeGenerator = new SnowflakeIdGenerator();

/**
 * 生成雪花算法ID
 */
export const generateSnowflakeId = (): string => {
  return snowflakeGenerator.nextId();
};

/**
 * 生成带前缀的事件ID
 */
export const generateEventId = (prefix: string = 'evt'): string => {
  return `${prefix}_${snowflakeGenerator.nextId()}`;
};

export default SnowflakeIdGenerator;