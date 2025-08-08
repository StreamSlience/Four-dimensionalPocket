import React, { useState, useEffect } from 'react';
import {
  Card,
  Input,
  Button,
  Space,
  Typography,
  Checkbox,
  Row,
  Col,
  Alert,
  Divider,
  Tag,
  List
} from 'antd';
import {
  PlayCircleOutlined,
  ClearOutlined,
  CopyOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';

const { TextArea } = Input;
const { Title, Text } = Typography;

interface MatchResult {
  match: string;
  index: number;
  groups?: string[];
}

const RegexTester: React.FC = () => {
  const [regex, setRegex] = useState('');
  const [testText, setTestText] = useState('');
  const [flags, setFlags] = useState({
    global: true,
    ignoreCase: false,
    multiline: false,
    dotAll: false
  });
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [error, setError] = useState('');
  const [highlightedText, setHighlightedText] = useState('');

  // 实时匹配
  useEffect(() => {
    if (!regex || !testText) {
      setMatches([]);
      setHighlightedText(testText);
      setError('');
      return;
    }

    try {
      const flagString = (
        (flags.global ? 'g' : '') +
        (flags.ignoreCase ? 'i' : '') +
        (flags.multiline ? 'm' : '') +
        (flags.dotAll ? 's' : '')
      );
      
      const regexObj = new RegExp(regex, flagString);
      const matchResults: MatchResult[] = [];
      let match;
      let lastIndex = 0;
      let highlighted = '';

      if (flags.global) {
        while ((match = regexObj.exec(testText)) !== null) {
          matchResults.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1)
          });
          
          // 防止无限循环
          if (match.index === regexObj.lastIndex) {
            regexObj.lastIndex++;
          }
        }
      } else {
        match = regexObj.exec(testText);
        if (match) {
          matchResults.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1)
          });
        }
      }

      // 生成高亮文本
      if (matchResults.length > 0) {
        matchResults.forEach((result, index) => {
          highlighted += testText.slice(lastIndex, result.index);
          highlighted += `<mark style="background-color: #fff3cd; color: #856404; padding: 2px 4px; border-radius: 3px; font-weight: 500;">${result.match}</mark>`;
          lastIndex = result.index + result.match.length;
        });
        highlighted += testText.slice(lastIndex);
      } else {
        highlighted = testText;
      }

      setMatches(matchResults);
      setHighlightedText(highlighted);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '正则表达式错误');
      setMatches([]);
      setHighlightedText(testText);
    }
  }, [regex, testText, flags]);

  const handleClear = () => {
    setRegex('');
    setTestText('');
    setMatches([]);
    setError('');
    setHighlightedText('');
  };

  const handleCopyMatches = () => {
    const matchText = matches.map(m => m.match).join('\n');
    navigator.clipboard.writeText(matchText);
  };

  const commonRegexPatterns = [
    { label: '邮箱', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}' },
    { label: '手机号', pattern: '1[3-9]\\d{9}' },
    { label: 'IP地址', pattern: '\\b(?:[0-9]{1,3}\\.){3}[0-9]{1,3}\\b' },
    { label: 'URL', pattern: 'https?://[^\\s]+' },
    { label: '数字', pattern: '\\d+' },
    { label: '中文', pattern: '[\\u4e00-\\u9fa5]+' }
  ];

  return (
    <div style={{ padding: '0 8px' }}>
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ 
          margin: 0,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          正则表达式测试工具
        </Title>
        <Text type="secondary">测试和验证正则表达式，支持实时匹配和高亮显示</Text>
      </div>

      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card 
            title="正则表达式配置" 
            styles={{
              body: { padding: '20px' }
            }}
            style={{
              borderRadius: 12,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size={16}>
              <div>
                <Text strong>正则表达式</Text>
                <Input
                  value={regex}
                  onChange={(e) => setRegex(e.target.value)}
                  placeholder="请输入正则表达式"
                  style={{ marginTop: 8 }}
                  status={error ? 'error' : ''}
                />
                {error && (
                  <Alert
                    message={error}
                    type="error"
                    showIcon
                    style={{ marginTop: 8 }}
                  />
                )}
              </div>

              <div>
                <Text strong>匹配选项</Text>
                <div style={{ marginTop: 8 }}>
                  <Space wrap>
                    <Checkbox
                      checked={flags.global}
                      onChange={(e) => setFlags(prev => ({ ...prev, global: e.target.checked }))}
                    >
                      全局匹配 (g)
                    </Checkbox>
                    <Checkbox
                      checked={flags.ignoreCase}
                      onChange={(e) => setFlags(prev => ({ ...prev, ignoreCase: e.target.checked }))}
                    >
                      忽略大小写 (i)
                    </Checkbox>
                    <Checkbox
                      checked={flags.multiline}
                      onChange={(e) => setFlags(prev => ({ ...prev, multiline: e.target.checked }))}
                    >
                      多行模式 (m)
                    </Checkbox>
                    <Checkbox
                      checked={flags.dotAll}
                      onChange={(e) => setFlags(prev => ({ ...prev, dotAll: e.target.checked }))}
                    >
                      点号匹配所有 (s)
                    </Checkbox>
                  </Space>
                </div>
              </div>

              <div>
                <Text strong>常用正则模式</Text>
                <div style={{ marginTop: 8 }}>
                  <Space wrap>
                    {commonRegexPatterns.map((pattern, index) => (
                      <Tag
                        key={index}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setRegex(pattern.pattern)}
                      >
                        {pattern.label}
                      </Tag>
                    ))}
                  </Space>
                </div>
              </div>

              <Space>
                <Button
                  type="primary"
                  icon={<PlayCircleOutlined />}
                  disabled={!regex || !testText}
                >
                  实时匹配已启用
                </Button>
                <Button
                  icon={<ClearOutlined />}
                  onClick={handleClear}
                >
                  清空
                </Button>
              </Space>
            </Space>
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card 
            title="测试文本" 
            styles={{
              body: { padding: '20px' }
            }}
            style={{
              borderRadius: 12,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size={16}>
              <div>
                <Text strong>输入测试文本</Text>
                <TextArea
                  value={testText}
                  onChange={(e) => setTestText(e.target.value)}
                  placeholder="请输入要测试的文本内容"
                  rows={8}
                  style={{ marginTop: 8 }}
                />
              </div>

              <div>
                <Text strong>高亮显示结果</Text>
                <div
                  style={{
                    marginTop: 8,
                    padding: 16,
                    border: '1px solid #d9d9d9',
                    borderRadius: 6,
                    backgroundColor: '#fafafa',
                    minHeight: 120,
                    maxHeight: 200,
                    overflow: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    lineHeight: 1.6
                  }}
                  dangerouslySetInnerHTML={{ __html: highlightedText }}
                />
              </div>
            </Space>
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col span={24}>
          <Card 
            title={
              <Space>
                <InfoCircleOutlined />
                匹配结果
                {matches.length > 0 && (
                  <Tag color="success">{matches.length} 个匹配</Tag>
                )}
              </Space>
            }
            extra={
              matches.length > 0 && (
                <Button
                  size="small"
                  icon={<CopyOutlined />}
                  onClick={handleCopyMatches}
                >
                  复制匹配结果
                </Button>
              )
            }
            styles={{
              body: { padding: '20px' }
            }}
            style={{
              borderRadius: 12,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          >
            {matches.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                <InfoCircleOutlined style={{ fontSize: 48, marginBottom: 16 }} />
                <div>暂无匹配结果</div>
                <div style={{ fontSize: 12, marginTop: 8 }}>请输入正则表达式和测试文本</div>
              </div>
            ) : (
              <List
                dataSource={matches}
                renderItem={(match, index) => (
                  <List.Item>
                    <div style={{ width: '100%' }}>
                      <Space direction="vertical" style={{ width: '100%' }}>
                        <div>
                          <Tag color="blue">匹配 {index + 1}</Tag>
                          <Text strong>位置: {match.index}</Text>
                          <Text style={{ marginLeft: 16 }}>长度: {match.match.length}</Text>
                        </div>
                        <div>
                          <Text>匹配内容: </Text>
                          <Text code style={{ backgroundColor: '#fff3cd', color: '#856404' }}>
                            {match.match}
                          </Text>
                        </div>
                        {match.groups && match.groups.length > 0 && (
                          <div>
                            <Text>捕获组: </Text>
                            <Space wrap>
                              {match.groups.map((group, groupIndex) => (
                                <Tag key={groupIndex} color="geekblue">
                                  ${groupIndex + 1}: {group || '(空)'}
                                </Tag>
                              ))}
                            </Space>
                          </div>
                        )}
                      </Space>
                    </div>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default RegexTester;