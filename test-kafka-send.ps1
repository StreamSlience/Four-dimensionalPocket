# 测试Kafka消息发送脚本

Write-Host "=== 测试Kafka连接 ===" -ForegroundColor Green
$connectionTest = Invoke-RestMethod -Uri "http://localhost:8080/api/kafka/test-connection" -Method POST -ContentType "application/json" -Body '{"brokers": "192.168.31.133:9092"}'
Write-Host "连接状态: $($connectionTest.success)" -ForegroundColor $(if($connectionTest.success) {'Green'} else {'Red'})
Write-Host "Topic数量: $($connectionTest.topicCount)"
Write-Host "可用Topics: $($connectionTest.topics -join ', ')"

Write-Host "`n=== 测试消息发送 ===" -ForegroundColor Green
$testMessage = @{
    brokers = "192.168.31.133:9092"
    topic = "com.dbapp.aidsc.asset.api"
    key = "test-key-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
    message = @{
        timestamp = (Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')
        eventId = "test-$(Get-Random -Minimum 1000 -Maximum 9999)"
        message = "测试消息发送到远程Kafka - $(Get-Date)"
        source = "PowerShell测试脚本"
    } | ConvertTo-Json -Compress
} | ConvertTo-Json

Write-Host "发送消息: $($testMessage)" -ForegroundColor Yellow

try {
    $sendResult = Invoke-RestMethod -Uri "http://localhost:8080/api/kafka/send-message" -Method POST -ContentType "application/json" -Body $testMessage
    Write-Host "发送结果:" -ForegroundColor Green
    Write-Host "  成功: $($sendResult.success)" -ForegroundColor $(if($sendResult.success) {'Green'} else {'Red'})
    Write-Host "  Topic: $($sendResult.topic)"
    Write-Host "  Key: $($sendResult.key)"
    Write-Host "  消息: $($sendResult.message)"
    
    if ($sendResult.success) {
        Write-Host "`n✅ 消息已成功发送到远程Kafka!" -ForegroundColor Green
    } else {
        Write-Host "`n❌ 消息发送失败!" -ForegroundColor Red
    }
} catch {
    Write-Host "发送消息时出错: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== 测试完成 ===" -ForegroundColor Green