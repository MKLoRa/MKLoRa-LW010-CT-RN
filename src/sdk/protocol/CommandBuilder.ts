/**
 * BLE command frame builder — LW010-CT 010协议.md
 * Format: HEAD + FLAG + CMD(1) + SUB_CMD(1) + LEN + DATA
 */

import {fetchHexValue} from '../../utils/BleHexUtils';
import {PROTOCOL} from '../MKCTSDKDefines';

export function buildReadCommand(cmdFlag: string): string {
  return `ed00${cmdFlag.toLowerCase()}00`;
}

export function buildWriteCommand(cmdFlag: string, dataHex: string): string {
  const len = dataHex.length / 2;
  const lenHex = fetchHexValue(len, 1);
  return `ed01${cmdFlag.toLowerCase()}${lenHex}${dataHex.toLowerCase()}`;
}

export function buildPasswordCommand(password: string): string {
  let cmd = 'ed01000108';
  for (let i = 0; i < password.length; i++) {
    cmd += password.charCodeAt(i).toString(16);
  }
  return cmd;
}

export function buildPacketWriteCommand(
  cmdFlag: string,
  packetNum: number,
  packetSeq: number,
  dataHex: string,
): string {
  const len = dataHex.length / 2;
  const lenHex = fetchHexValue(len, 1);
  const numHex = fetchHexValue(packetNum, 1);
  const seqHex = fetchHexValue(packetSeq, 1);
  return `ee01${cmdFlag.toLowerCase()}${numHex}${seqHex}${lenHex}${dataHex.toLowerCase()}`;
}

export {PROTOCOL};
