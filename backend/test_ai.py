import sys
sys.path.insert(0, '.')
from app.services.ai_assistant import AIAssistantService
import asyncio

async def test():
    service = AIAssistantService()
    result = await service.analyze_market('BTC', '1h')
    print('Success:', 'error' not in result)
    if 'error' in result:
        print('Error:', result['error'])
    else:
        print('Symbol:', result['symbol'])
        print('Data source:', result['data_source'])
        print('Is demo:', result['is_demo_data'])

asyncio.run(test())