#!/usr/bin/env python3
"""Generate MKCTTaskAdopter.ts from MKCTTaskAdopter.m"""
import re
from pathlib import Path

M_PATH = Path('/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-CT/MKLoRaWAN-CT/Classes/SDK/MKCTTaskAdopter.m')
OUT_PATH = Path('/Users/aa/Desktop/RN/MKLoRaWANCT/src/sdk/MKCTTaskAdopter.ts')

src = M_PATH.read_text()


def extract_method_body(signature_fragment: str) -> str:
    idx = src.find(signature_fragment)
    if idx < 0:
        raise ValueError(f'Method not found: {signature_fragment}')
    brace = src.find('{', idx)
    depth = 1
    i = brace + 1
    while i < len(src) and depth > 0:
        if src[i] == '{':
            depth += 1
        elif src[i] == '}':
            depth -= 1
        i += 1
    return src[brace + 1 : i - 1]


def convert_objc_body(body: str, use_result_dic: bool = True) -> str:
    b = body
    b = re.sub(r'mk_ct_taskOperationID operationID = mk_ct_defaultTaskOperationID;', '', b)
    b = re.sub(r'NSDictionary \*resultDic = @\{\};', 'let result: Record<string, unknown> = {};', b)
    b = re.sub(r'BOOL success = \[content isEqualToString:@"01"\];', "const success = content === '01';", b)

    b = re.sub(r'operationID = (mk_ct_\w+);', r'operationID = TaskOperationID.\1;', b)
    b = re.sub(r'resultDic = ', 'result = ', b)

    # NSDictionary *x = [MKCTSDKDataAdopter ...]
    b = re.sub(
        r'NSDictionary \*indicatorSettings = \[MKCTSDKDataAdopter fetchIndicatorSettings:content\];',
        'const indicatorSettings = fetchIndicatorSettings(content);',
        b,
    )
    b = re.sub(r'NSArray \*(\w+) = \[MKCTSDKDataAdopter (\w+):content\];', r'const \1 = \2(content);', b)
    b = re.sub(
        r'NSString \*relationship = \[MKCTSDKDataAdopter parseOtherRelationship:content\];',
        'const relationship = parseOtherRelationship(content);',
        b,
    )
    b = re.sub(
        r'NSArray \*conditionList = \[MKCTSDKDataAdopter parseOtherFilterConditionList:content\];',
        'const conditionList = parseOtherFilterConditionList(content);',
        b,
    )
    b = re.sub(
        r'NSString \*txPower = \[MKCTSDKDataAdopter fetchTxPowerValueString:content\];',
        'const txPower = fetchTxPowerValueString(content);',
        b,
    )

    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), content\.length\)\]',
        r'getDecimalStringWithHex(content, \1, content.length)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), (\d+)\)\]',
        r'getDecimalStringWithHex(content, \1, \2)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalStringWithHex:readString range:NSMakeRange\((\d+), (\d+)\)\]',
        r'getDecimalStringWithHex(readString, \1, \2)',
        b,
    )
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter getDecimalWithHex:readString range:NSMakeRange\((\d+), (\d+)\)\]',
        r'getDecimalWithHex(readString, \1, \2)',
        b,
    )
    b = re.sub(r'\[MKBLEBaseSDKAdopter signedHexTurnString:content\]', 'signedHexTurnString(content)', b)
    b = re.sub(
        r'\[MKBLEBaseSDKAdopter signedHexTurnString:\[content substringWithRange:NSMakeRange\((\d+), (\d+)\)\]\]',
        r'signedHexTurnString(hexSubstring(content, \1, \2))',
        b,
    )
    b = re.sub(r'\[MKBLEBaseSDKAdopter binaryByhex:content\]', 'binaryByHex(content)', b)

    b = re.sub(
        r'\[content substringWithRange:NSMakeRange\((\d+), (\d+)\)\]',
        r'hexSubstring(content, \1, \2)',
        b,
    )
    b = re.sub(
        r'\[readString substringWithRange:NSMakeRange\((\d+), (\d+)\)\]',
        r'readString.substring(\1, \1 + \2)',
        b,
    )

    if 'NSString *macAddress' in b:
        b = b.replace(
            'NSString *macAddress = [NSString stringWithFormat:@"%@:%@:%@:%@:%@:%@",[content substringWithRange:NSMakeRange(0, 2)],[content substringWithRange:NSMakeRange(2, 2)],[content substringWithRange:NSMakeRange(4, 2)],[content substringWithRange:NSMakeRange(6, 2)],[content substringWithRange:NSMakeRange(8, 2)],[content substringWithRange:NSMakeRange(10, 2)]];',
            'const macAddress = `${hexSubstring(content, 0, 2)}:${hexSubstring(content, 2, 2)}:${hexSubstring(content, 4, 2)}:${hexSubstring(content, 6, 2)}:${hexSubstring(content, 8, 2)}:${hexSubstring(content, 10, 2)}`;',
        )
    b = re.sub(r'\[macAddress uppercaseString\]', 'macAddress.toUpperCase()', b)

    b = b.replace(
        'NSString *temperature = [NSString stringWithFormat:@"%@",[MKBLEBaseSDKAdopter signedHexTurnString:content]];',
        'const temperature = `${signedHexTurnString(content)}`;',
    )
    b = b.replace(
        'NSString *min = [NSString stringWithFormat:@"%@",[MKBLEBaseSDKAdopter signedHexTurnString:[content substringWithRange:NSMakeRange(0, 2)]]];',
        'const min = `${signedHexTurnString(hexSubstring(content, 0, 2))}`;',
    )
    b = b.replace(
        'NSString *max = [NSString stringWithFormat:@"%@",[MKBLEBaseSDKAdopter signedHexTurnString:[content substringWithRange:NSMakeRange(2, 2)]]];',
        'const max = `${signedHexTurnString(hexSubstring(content, 2, 2))}`;',
    )
    b = b.replace(
        '@"rssi":[NSString stringWithFormat:@"%ld",(long)[[MKBLEBaseSDKAdopter signedHexTurnString:content] integerValue]],',
        'rssi: String(parseInt(signedHexTurnString(content), 10) || 0),',
    )

    b = re.sub(r'BOOL (\w+) = \[content isEqualToString:@"01"\];', r"const \1 = content === '01';", b)
    b = re.sub(r'BOOL (\w+) = \(\[content isEqualToString:@"01"\]\);', r"const \1 = content === '01';", b)
    b = re.sub(r'BOOL need = \(\[content isEqualToString:@"01"\]\);', "const need = content === '01';", b)
    b = re.sub(
        r'BOOL (\w+) = \(\[\[content substringWithRange:NSMakeRange\((\d+), (\d+)\)\] isEqualToString:@"01"\]\);',
        r"const \1 = hexSubstring(content, \2, \3) === '01';",
        b,
    )

    b = re.sub(
        r'BOOL (\w+) = \(\[\[binary substringWithRange:NSMakeRange\((\d+), 1\)\] isEqualToString:@"1"\]\);',
        r"const \1 = binary.charAt(\2) === '1';",
        b,
    )

    b = re.sub(r'NSString \*(\w+) = ', r'const \1 = ', b)

    b = re.sub(
        r'NSData \*passwordData = \[data subdataWithRange:NSMakeRange\(4, data\.length - 4\)\];\s*NSString \*password = \[\[NSString alloc\] initWithData:passwordData encoding:NSUTF8StringEncoding\];',
        'const password = utf8StringFromData(data, 4);',
        b,
    )
    b = re.sub(
        r'NSData \*nameData = \[data subdataWithRange:NSMakeRange\(5, data\.length - 5\)\];\s*NSString \*deviceName = \[\[NSString alloc\] initWithData:nameData encoding:NSUTF8StringEncoding\];',
        'const deviceName = utf8StringFromData(data, 5);',
        b,
    )
    b = re.sub(
        r'NSString \*url = @"";\s*if \(content\.length > 0\) \{\s*NSData \*urlData = \[data subdataWithRange:NSMakeRange\(5, data\.length - 5\)\];\s*url = \[\[NSString alloc\] initWithData:urlData encoding:NSUTF8StringEncoding\];\s*\}',
        "let url = '';\n        if (content.length > 0) {\n          url = utf8StringFromData(data, 5);\n        }",
        b,
        flags=re.S,
    )

    b = re.sub(r'@\{', '{', b)
    b = re.sub(r'@\((\w+)\)', r'\1', b)
    b = re.sub(r'@""', "''", b)
    b = re.sub(r'@\[\]', '[]', b)
    b = re.sub(r'\(MKValidStr\((\w+)\) \? \1 : ""\)', r'(isValidStr(\1) ? \1 : \'\')', b)
    b = re.sub(r'\(MKValidArray\((\w+)\) \? \1 : \[\]\)', r'(isValidArray(\1) ? \1 : [])', b)

    b = re.sub(r'if \(\[cmd isEqualToString:@"([^"]+)"\]\)', r"if (cmd === '\1')", b)
    b = re.sub(r'\}else if \(\[cmd isEqualToString:@"([^"]+)"\]\)', r"} else if (cmd === '\1')", b)

    # inline dict values still using bracket syntax
    b = re.sub(r'@"(\w+)":', r'\1:', b)

    # cleanup leftover MKBLE in dict literals
    b = re.sub(
        r':\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), content\.length\)\]',
        r': getDecimalStringWithHex(content, \1, content.length)',
        b,
    )
    b = re.sub(
        r':\[MKBLEBaseSDKAdopter getDecimalStringWithHex:content range:NSMakeRange\((\d+), (\d+)\)\]',
        r': getDecimalStringWithHex(content, \1, \2)',
        b,
    )
    b = re.sub(r':\[MKBLEBaseSDKAdopter signedHexTurnString:content\]', ': signedHexTurnString(content)', b)

    return b


read_body = extract_method_body('parseCustomReadData:(NSString *)content cmd:(NSString *)cmd data:(NSData *)data')
config_body = extract_method_body('parseCustomConfigData:(NSString *)content cmd:(NSString *)cmd')

read_ts = convert_objc_body(read_body)
config_ts = convert_objc_body(config_body, use_result_dic=False)

header = '''/**
 * MKCTTaskAdopter — TypeScript port of MKCTTaskAdopter.m
 */

import {
  hexStringFromData,
  getDecimalWithHex,
  getDecimalStringWithHex,
  signedHexTurnString,
} from '../utils/BleHexUtils';
import {TaskOperationID} from './TaskOperationID';
import {
  fetchIndicatorSettings,
  fetchTxPowerValueString,
  parseFilterMacList,
  parseTimingModeReportingTimePoint,
  parseTimeSegmentedModeTimePeriodSetting,
  parseOtherRelationship,
  parseOtherFilterConditionList,
} from './MKCTSDKDataAdopter';

export const mk_ct_totalNumKey = 'mk_ct_totalNumKey';
export const mk_ct_totalIndexKey = 'mk_ct_totalIndexKey';
export const mk_ct_contentKey = 'mk_ct_contentKey';

export type TaskParseResult =
  | {operationID: TaskOperationID; result: Record<string, unknown>}
  | {};

function normalizeUuid(uuid: string): string {
  return uuid.replace(/-/g, '').toUpperCase();
}

function hexSubstring(hex: string, start: number, length: number): string {
  return hex.substring(start, start + length);
}

function utf8StringFromData(data: Uint8Array, start: number): string {
  try {
    return new TextDecoder('utf-8').decode(data.subarray(start));
  } catch {
    return '';
  }
}

function isValidStr(value: string | null | undefined): boolean {
  return typeof value === 'string' && value !== '';
}

function isValidArray(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

const HEX_BINARY_MAP: Record<string, string> = {
  '0': '0000', '1': '0001', '2': '0010', '3': '0011', '4': '0100', '5': '0101',
  '6': '0110', '7': '0111', '8': '1000', '9': '1001', A: '1010', a: '1010',
  B: '1011', b: '1011', C: '1100', c: '1100', D: '1101', d: '1101',
  E: '1110', e: '1110', F: '1111', f: '1111',
};

function binaryByHex(hex: string): string {
  if (!isValidStr(hex) || !/^[0-9A-Fa-f]+$/.test(hex)) {
    return '';
  }
  let normalized = hex;
  if (normalized.length % 2 !== 0) {
    normalized = '0'.repeat(2 - (normalized.length % 2)) + normalized;
  }
  let binaryString = '';
  for (let i = 0; i < normalized.length; i++) {
    binaryString += HEX_BINARY_MAP[normalized[i]] ?? '';
  }
  return binaryString;
}

function dataParserGetDataSuccess(
  returnData: Record<string, unknown> | null | undefined,
  operationID: TaskOperationID,
): TaskParseResult {
  if (!returnData) {
    return {};
  }
  return {operationID, result: returnData};
}

function parseCustomData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const headerString = readString.substring(0, 2);
  if (headerString === 'ee') {
    return parsePacketData(readData);
  }
  if (headerString !== 'ed') {
    return {};
  }
  const dataLen = getDecimalWithHex(readString, 8, 2);
  if (readData.length !== dataLen + 5) {
    return {};
  }
  const flag = readString.substring(2, 4);
  const cmd = readString.substring(4, 8);
  const content = readString.substring(10, 10 + dataLen * 2);
  if (flag === '00') {
    return parseCustomReadData(content, cmd, readData);
  }
  if (flag === '01') {
    return parseCustomConfigData(content, cmd);
  }
  return {};
}

function parsePacketData(readData: Uint8Array): TaskParseResult {
  const readString = hexStringFromData(readData);
  const flag = readString.substring(2, 4);
  const cmd = readString.substring(4, 8);
  if (flag === '00') {
    const totalNum = getDecimalStringWithHex(readString, 8, 2);
    const index = getDecimalStringWithHex(readString, 10, 2);
    const len = getDecimalWithHex(readString, 12, 2);
    if (Number(index) >= Number(totalNum)) {
      return {};
    }
    let operationID = TaskOperationID.mk_ct_defaultTaskOperationID;
    const subData = readData.subarray(7, 7 + len);
    const resultDic: Record<string, unknown> = {
      [mk_ct_totalNumKey]: totalNum,
      [mk_ct_totalIndexKey]: index,
      [mk_ct_contentKey]: subData,
    };
    if (cmd === '041a') {
      operationID = TaskOperationID.mk_ct_taskReadFilterAdvNameListOperation;
    }
    return dataParserGetDataSuccess(resultDic, operationID);
  }
  if (flag === '01') {
    let operationID = TaskOperationID.mk_ct_defaultTaskOperationID;
    const content = readString.substring(10, 12);
    const success = content === '01';
    if (cmd === '041a') {
      operationID = TaskOperationID.mk_ct_taskConfigFilterAdvNameListOperation;
    }
    return dataParserGetDataSuccess({success}, operationID);
  }
  return {};
}

function parseCustomReadData(
  content: string,
  cmd: string,
  data: Uint8Array,
): TaskParseResult {
  let operationID = TaskOperationID.mk_ct_defaultTaskOperationID;
  let result: Record<string, unknown> = {};
'''

read_footer = '''
  return dataParserGetDataSuccess(result, operationID);
}

function parseCustomConfigData(content: string, cmd: string): TaskParseResult {
  let operationID = TaskOperationID.mk_ct_defaultTaskOperationID;
  const success = content === '01';
'''

config_footer = '''
  return dataParserGetDataSuccess({success}, operationID);
}

export function parseReadDataWithCharacteristic(
  uuid: string,
  data: Uint8Array,
): TaskParseResult {
  const normalized = normalizeUuid(uuid);
  if (normalized === '2A24') {
    const modeID = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {modeID},
      TaskOperationID.mk_ct_taskReadDeviceModelOperation,
    );
  }
  if (normalized === '2A26') {
    const firmware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {firmware},
      TaskOperationID.mk_ct_taskReadFirmwareOperation,
    );
  }
  if (normalized === '2A27') {
    const hardware = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {hardware},
      TaskOperationID.mk_ct_taskReadHardwareOperation,
    );
  }
  if (normalized === '2A28') {
    const software = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {software},
      TaskOperationID.mk_ct_taskReadSoftwareOperation,
    );
  }
  if (normalized === '2A29') {
    const manufacturer = utf8StringFromData(data, 0);
    return dataParserGetDataSuccess(
      {manufacturer},
      TaskOperationID.mk_ct_taskReadManufacturerOperation,
    );
  }
  if (normalized === 'AA00') {
    const hexContent = hexStringFromData(data);
    let state = '';
    if (hexContent.length === 12) {
      state = hexContent.substring(10, 12);
    }
    return dataParserGetDataSuccess(
      {state},
      TaskOperationID.mk_ct_connectPasswordOperation,
    );
  }
  if (normalized === 'AA02') {
    return parseCustomData(data);
  }
  return {};
}

export function parseWriteDataWithCharacteristic(
  _uuid: string,
  _data: Uint8Array,
): TaskParseResult {
  return {};
}
'''

# indent converted bodies
def indent_block(block: str, spaces: int = 2) -> str:
    lines = []
    for line in block.splitlines():
        if line.strip():
            lines.append(' ' * spaces + line)
        else:
            lines.append('')
    return '\n'.join(lines)

output = (
    header
    + indent_block(read_ts)
    + read_footer
    + indent_block(config_ts)
    + config_footer
)

OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
OUT_PATH.write_text(output)
print(f'Wrote {OUT_PATH} ({len(output)} bytes, {output.count(chr(10))} lines)')