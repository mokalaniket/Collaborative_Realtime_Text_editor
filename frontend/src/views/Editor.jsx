import React, { useEffect, useMemo, useRef, useState } from 'react';
import Navbar from '../Components/Navbar';
import { getDocument } from '../API';
import { WebSocketService } from '../services/WebSocketService';
import ActiveUsersPanel from '../Components/ActiveUsersPanel';

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

const escapeHtml = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const htmlToPlainText = (html) => {
  const container = document.createElement('div');
  container.innerHTML = html || '';
  return (container.innerText || container.textContent || '').replace(/\r\n/g, '\n');
};

const sequenceToPlainText = (sequence) =>
  sequence.map((item) => (item.value === '\n' ? '\n' : item.value)).join('');

const renderSequenceToHtml = (sequence) => {
  let html = '';
  let bold = false;
  let italic = false;
  let underline = false;

  sequence.forEach((item) => {
    if (item.bold && !bold) {
      html += '<strong>';
      bold = true;
    } else if (!item.bold && bold) {
      html += '</strong>';
      bold = false;
    }

    if (item.italic && !italic) {
      html += '<em>';
      italic = true;
    } else if (!item.italic && italic) {
      html += '</em>';
      italic = false;
    }

    if (item.underline && !underline) {
      html += '<u>';
      underline = true;
    } else if (!item.underline && underline) {
      html += '</u>';
      underline = false;
    }

    if (item.value === '\n') {
      if (bold) {
        html += '</strong>';
        bold = false;
      }
      if (italic) {
        html += '</em>';
        italic = false;
      }
      if (underline) {
        html += '</u>';
        underline = false;
      }
      html += '<br>';
    } else {
      html += escapeHtml(item.value);
    }
  });

  if (bold) {
    html += '</strong>';
  }
  if (italic) {
    html += '</em>';
  }
  if (underline) {
    html += '</u>';
  }

  return html;
};

const cloneSequence = (sequence) => sequence.map((item) => ({ ...item }));

const normalizeSequence = (sequence) =>
  Array.isArray(sequence)
    ? sequence
        .filter(Boolean)
        .map((item) => ({
          value: item.value ?? '',
          fractionIndex: item.fractionIndex ?? '',
          bold: Boolean(item.bold),
          italic: Boolean(item.italic),
          underline: Boolean(item.underline)
        }))
        .sort((left, right) => {
          if (left.fractionIndex < right.fractionIndex) {
            return -1;
          }
          if (left.fractionIndex > right.fractionIndex) {
            return 1;
          }
          return 0;
        })
    : [];

const getLogicalOffset = (root, container, offset) => {
  let logicalOffset = 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ALL);
  let currentNode = walker.currentNode;

  while (currentNode) {
    if (currentNode === container) {
      if (currentNode.nodeType === Node.TEXT_NODE) {
        return logicalOffset + offset;
      }

      const limit = Math.min(offset, currentNode.childNodes.length);
      for (let index = 0; index < limit; index += 1) {
        const child = currentNode.childNodes[index];
        if (child.nodeType === Node.TEXT_NODE) {
          logicalOffset += child.textContent.length;
        } else if (child.nodeName === 'BR') {
          logicalOffset += 1;
        }
      }

      return logicalOffset;
    }

    if (currentNode.nodeType === Node.TEXT_NODE) {
      logicalOffset += currentNode.textContent.length;
    } else if (currentNode.nodeName === 'BR') {
      logicalOffset += 1;
    }

    currentNode = walker.nextNode();
  }

  return logicalOffset;
};

const getSelectionOffsets = (root) => {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return { start: 0, end: 0 };
  }

  const range = selection.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) {
    return { start: 0, end: 0 };
  }

  return {
    start: getLogicalOffset(root, range.startContainer, range.startOffset),
    end: getLogicalOffset(root, range.endContainer, range.endOffset)
  };
};

const getCursorOffset = (root) => getSelectionOffsets(root).end;

const getRangeForOffset = (root, offset) => {
  const safeOffset = Math.max(0, offset);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ALL);
  const range = document.createRange();
  let currentOffset = 0;
  let node = walker.nextNode();

  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const nextOffset = currentOffset + node.textContent.length;
      if (safeOffset <= nextOffset) {
        range.setStart(node, Math.max(0, safeOffset - currentOffset));
        range.collapse(true);
        return range;
      }
      currentOffset = nextOffset;
    } else if (node.nodeName === 'BR') {
      const nextOffset = currentOffset + 1;
      if (safeOffset <= nextOffset) {
        range.setStartAfter(node);
        range.collapse(true);
        return range;
      }
      currentOffset = nextOffset;
    }
    node = walker.nextNode();
  }

  range.selectNodeContents(root);
  range.collapse(false);
  return range;
};

const setSelectionOffsets = (root, start, end = start) => {
  if (!root) {
    return;
  }

  const selection = window.getSelection();
  if (!selection) {
    return;
  }

  const startRange = getRangeForOffset(root, start);
  const endRange = getRangeForOffset(root, end);
  const range = document.createRange();
  range.setStart(startRange.startContainer, startRange.startOffset);
  range.setEnd(endRange.startContainer, endRange.startOffset);
  selection.removeAllRanges();
  selection.addRange(range);
};

const getCursorCoordinates = (root, position) => {
  if (!root) {
    return null;
  }

  const range = getRangeForOffset(root, position);
  let rect = range.getBoundingClientRect();
  let cleanup = null;

  if (!rect || (rect.width === 0 && rect.height === 0)) {
    const marker = document.createElement('span');
    marker.textContent = '\u200b';
    marker.className = 'remote-cursor-marker';
    range.insertNode(marker);
    rect = marker.getBoundingClientRect();
    cleanup = () => marker.parentNode?.removeChild(marker);
  }

  const containerRect = root.getBoundingClientRect();
  const lineHeight = parseFloat(window.getComputedStyle(root).lineHeight) || 22;
  const coordinates = {
    x: rect.left - containerRect.left + root.scrollLeft,
    y: rect.top - containerRect.top + root.scrollTop,
    lineHeight
  };

  cleanup?.();
  return coordinates;
};

const getEditorFormattingState = () => ({
  bold: typeof document.queryCommandState === 'function' ? document.queryCommandState('bold') : false,
  italic: typeof document.queryCommandState === 'function' ? document.queryCommandState('italic') : false,
  underline: typeof document.queryCommandState === 'function' ? document.queryCommandState('underline') : false
});

const sharedPrefixLength = (left, right) => {
  const max = Math.min(left.length, right.length);
  let index = 0;
  while (index < max && left[index] === right[index]) {
    index += 1;
  }
  return index;
};

const sharedSuffixLength = (left, right, prefixLength) => {
  let leftIndex = left.length - 1;
  let rightIndex = right.length - 1;
  let shared = 0;

  while (
    leftIndex >= prefixLength &&
    rightIndex >= prefixLength &&
    left[leftIndex] === right[rightIndex]
  ) {
    shared += 1;
    leftIndex -= 1;
    rightIndex -= 1;
  }

  return shared;
};

const getIntegerLength = (head) => {
  if (head >= 'a' && head <= 'z') {
    return head.charCodeAt(0) - 'a'.charCodeAt(0) + 2;
  }
  if (head >= 'A' && head <= 'Z') {
    return 'Z'.charCodeAt(0) - head.charCodeAt(0) + 2;
  }
  throw new Error(`invalid order key head: ${head}`);
};

const getIntegerPart = (key) => key.slice(0, getIntegerLength(key[0]));

const midpoint = (a, b, digits) => {
  const zero = digits[0];

  if (b != null && a >= b) {
    throw new Error(`${a} >= ${b}`);
  }

  if ((a.length > 0 && a[a.length - 1] === zero) || (b != null && b.length > 0 && b[b.length - 1] === zero)) {
    throw new Error('trailing zero');
  }

  if (b != null) {
    let n = 0;
    while (n < a.length && n < b.length && (a[n] === b[n] || a[n] === zero)) {
      n += 1;
    }
    if (n > 0) {
      return b.slice(0, n) + midpoint(a.slice(n), b.slice(n), digits);
    }
  }

  const digitA = a ? digits.indexOf(a[0]) : 0;
  const digitB = b && b.length ? digits.indexOf(b[0]) : digits.length;

  if (digitB - digitA > 1) {
    return digits[Math.round(0.5 * (digitA + digitB))];
  }

  if (b != null && b.length > 1) {
    return b.slice(0, 1);
  }

  return digits[digitA] + midpoint(a.slice(1), null, digits);
};

const incrementInteger = (value, digits) => {
  const head = value[0];
  const chars = value.slice(1).split('');
  let carry = true;

  for (let index = chars.length - 1; carry && index >= 0; index -= 1) {
    const digit = digits.indexOf(chars[index]) + 1;
    if (digit === digits.length) {
      chars[index] = digits[0];
    } else {
      chars[index] = digits[digit];
      carry = false;
    }
  }

  if (carry) {
    if (head === 'Z') {
      return `a${digits[0]}`;
    }
    if (head === 'z') {
      return null;
    }
    const nextHead = String.fromCharCode(head.charCodeAt(0) + 1);
    if (nextHead > 'a') {
      return `${nextHead}${digits[0]}${chars.join('')}`;
    }
    return `${head}${chars.slice(0, chars.length - 1).join('')}`;
  }

  return `${head}${chars.join('')}`;
};

const decrementInteger = (value, digits) => {
  const head = value[0];
  const chars = value.slice(1).split('');
  let borrow = true;

  for (let index = chars.length - 1; borrow && index >= 0; index -= 1) {
    const digit = digits.indexOf(chars[index]) - 1;
    if (digit === -1) {
      chars[index] = digits[digits.length - 1];
    } else {
      chars[index] = digits[digit];
      borrow = false;
    }
  }

  if (borrow) {
    if (head === 'a') {
      return `Z${digits[digits.length - 1]}`;
    }
    if (head === 'A') {
      return null;
    }
    const nextHead = String.fromCharCode(head.charCodeAt(0) - 1);
    if (nextHead < 'Z') {
      return `${nextHead}${digits[digits.length - 1]}${chars.join('')}`;
    }
    return `${head}${chars.slice(0, chars.length - 1).join('')}`;
  }

  return `${head}${chars.join('')}`;
};

const generateKeyBetween = (left, right, digits = DIGITS) => {
  if (left != null && right != null && left >= right) {
    throw new Error(`${left} >= ${right}`);
  }

  if (left == null) {
    if (right == null) {
      return `a${digits[0]}`;
    }
    const integerPart = getIntegerPart(right);
    const fractionalPart = right.slice(integerPart.length);
    if (integerPart === `A${digits[0].repeat(26)}`) {
      return integerPart + midpoint('', fractionalPart, digits);
    }
    if (integerPart < right) {
      return integerPart;
    }
    const result = decrementInteger(integerPart, digits);
    if (result == null) {
      throw new Error('cannot decrement any more');
    }
    return result;
  }

  if (right == null) {
    const integerPart = getIntegerPart(left);
    const fractionalPart = left.slice(integerPart.length);
    const nextValue = incrementInteger(integerPart, digits);
    return nextValue == null ? integerPart + midpoint(fractionalPart, null, digits) : nextValue;
  }

  const leftInteger = getIntegerPart(left);
  const leftFraction = left.slice(leftInteger.length);
  const rightInteger = getIntegerPart(right);
  const rightFraction = right.slice(rightInteger.length);

  if (leftInteger === rightInteger) {
    return leftInteger + midpoint(leftFraction, rightFraction, digits);
  }

  const nextInteger = incrementInteger(leftInteger, digits);
  if (nextInteger == null) {
    throw new Error('cannot increment any more');
  }
  if (nextInteger < right) {
    return nextInteger;
  }
  return leftInteger + midpoint(leftFraction, null, digits);
};

const generateNKeysBetween = (left, right, count, digits = DIGITS) => {
  if (count === 0) {
    return [];
  }
  if (count === 1) {
    return [generateKeyBetween(left, right, digits)];
  }
  if (right == null) {
    const first = generateKeyBetween(left, right, digits);
    const result = [first];
    let previous = first;
    for (let index = 1; index < count; index += 1) {
      previous = generateKeyBetween(previous, null, digits);
      result.push(previous);
    }
    return result;
  }
  if (left == null) {
    const first = generateKeyBetween(left, right, digits);
    const result = [first];
    let previous = first;
    for (let index = 1; index < count; index += 1) {
      previous = generateKeyBetween(null, previous, digits);
      result.push(previous);
    }
    return result.reverse();
  }
  const middle = Math.floor(count / 2);
  const center = generateKeyBetween(left, right, digits);
  return [
    ...generateNKeysBetween(left, center, middle, digits),
    center,
    ...generateNKeysBetween(center, right, count - middle - 1, digits)
  ];
};

const createSequenceFromText = (text) => {
  if (!text) {
    return [];
  }

  const keys = generateNKeysBetween(null, null, text.length);
  return text.split('').map((character, index) => ({
    value: character,
    fractionIndex: keys[index],
    bold: false,
    italic: false,
    underline: false
  }));
};

const insertItemsIntoSequence = (sequence, items) => {
  const next = cloneSequence(sequence);
  items.forEach((item) => {
    if (next.some((existing) => existing.fractionIndex === item.fractionIndex)) {
      return;
    }
    let inserted = false;
    for (let index = 0; index < next.length; index += 1) {
      if (next[index].fractionIndex > item.fractionIndex) {
        next.splice(index, 0, { ...item });
        inserted = true;
        break;
      }
    }
    if (!inserted) {
      next.push({ ...item });
    }
  });
  return next;
};

const removeItemsFromSequence = (sequence, itemIds) => {
  const idSet = new Set(itemIds);
  return sequence.filter((item) => !idSet.has(item.fractionIndex));
};

const applyStyleToSequence = (sequence, itemIds, styles) => {
  const idSet = new Set(itemIds);
  return sequence.map((item) =>
    idSet.has(item.fractionIndex)
      ? {
          ...item,
          bold: styles.bold ?? item.bold,
          italic: styles.italic ?? item.italic,
          underline: styles.underline ?? item.underline
        }
      : item
  );
};

const getUsersFromPayload = (payload) => {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && Array.isArray(payload.activeUsers)) {
    return payload.activeUsers;
  }
  if (payload && typeof payload === 'object') {
    return Object.values(payload);
  }
  return [];
};

const ToolbarButton = ({ label, command, onClick }) => (
  <button
    type="button"
    onMouseDown={(event) => event.preventDefault()}
    onClick={() => onClick(command)}
    className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
  >
    {label}
  </button>
);

const createRealtimeClientId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `client-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const Editor = ({ documentId, user, sessionId, onBack, onLeave }) => {
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('Untitled Document');
  const [loading, setLoading] = useState(true);
  const [syncReady, setSyncReady] = useState(false);
  const [error, setError] = useState('');
  const [activeUsers, setActiveUsers] = useState([]);
  const [remoteCursors, setRemoteCursors] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [editorScroll, setEditorScroll] = useState({ top: 0, left: 0 });

  const editorRef = useRef(null);
  const wsRef = useRef(null);
  const sequenceRef = useRef([]);
  const pendingSelectionRef = useRef(null);
  const typingStyleRef = useRef({ bold: false, italic: false, underline: false });
  const realtimeClientIdRef = useRef(createRealtimeClientId());

  const updateContentFromSequence = (sequence, selection = null) => {
    const html = renderSequenceToHtml(sequence);
    sequenceRef.current = cloneSequence(sequence);
    setContent(html);
    if (selection) {
      pendingSelectionRef.current = selection;
    }
  };

  const remoteCursorDecorations = useMemo(
    () =>
      remoteCursors
        .map((cursor) => {
          const coordinates = getCursorCoordinates(editorRef.current, cursor.position);
          return coordinates ? { ...cursor, ...coordinates } : null;
        })
        .filter(Boolean),
    [content, remoteCursors, editorScroll]
  );

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content || '';
    }
    if (editorRef.current && pendingSelectionRef.current) {
      const { start, end } = pendingSelectionRef.current;
      setSelectionOffsets(editorRef.current, start, end);
      pendingSelectionRef.current = null;
    }
  }, [content]);

  useEffect(() => {
    const initializeEditor = async () => {
      try {
        const result = await getDocument(documentId);
        if (result.success) {
          const doc = result.document;
          setTitle(doc.title);
          setContent(doc.content || '');
        } else {
          setError('Failed to load document');
        }

        const ws = new WebSocketService(documentId);
        ws.setSessionInfo(realtimeClientIdRef.current, user);

        ws.subscribe('onConnect', () => {
          setWsConnected(true);
          setError('');
          ws.sendJoin();
          ws.requestSync();
        });

        ws.subscribe('onDisconnect', () => {
          setWsConnected(false);
          setSyncReady(false);
        });

        ws.subscribe('onEdit', (message) => {
          if (message.userId === realtimeClientIdRef.current) {
            return;
          }

          let nextSequence = cloneSequence(sequenceRef.current);
          if (message.operationType === 'INSERT' && Array.isArray(message.data?.items)) {
            nextSequence = insertItemsIntoSequence(nextSequence, normalizeSequence(message.data.items));
          } else if (message.operationType === 'DELETE' && Array.isArray(message.data?.itemIds)) {
            nextSequence = removeItemsFromSequence(nextSequence, message.data.itemIds);
          } else if (message.operationType === 'STYLE' && Array.isArray(message.data?.itemIds)) {
            nextSequence = applyStyleToSequence(nextSequence, message.data.itemIds, message.data.styles || {});
          } else if (message.content !== undefined) {
            setContent(message.content || '');
            return;
          }

          updateContentFromSequence(nextSequence);
        });

        ws.subscribe('onUserJoined', (message) => {
          setActiveUsers(getUsersFromPayload(message.data));
        });

        ws.subscribe('onUserLeft', (message) => {
          setActiveUsers(getUsersFromPayload(message.data));
          if (message?.userId) {
            setRemoteCursors((prev) => prev.filter((cursor) => cursor.userId !== message.userId));
          }
        });

        ws.subscribe('onSync', (message) => {
          if (message.content === undefined) {
            return;
          }

          const sequence = normalizeSequence(message.data?.sequence);
          if (sequence.length > 0) {
            updateContentFromSequence(sequence);
          } else {
            updateContentFromSequence(createSequenceFromText(htmlToPlainText(message.content || '')));
          }
          setActiveUsers(getUsersFromPayload(message.data));
          setSyncReady(true);
          setError('');
        });

        ws.subscribe('onCursor', (message) => {
          if (!message || message.userId === realtimeClientIdRef.current) {
            return;
          }

          setRemoteCursors((prev) => {
            const remaining = prev.filter((cursor) => cursor.userId !== message.userId);
            return [
              ...remaining,
              {
                userId: message.userId,
                userName: message.userName,
                position: message.position,
                color: message.data?.color
              }
            ];
          });
        });

        ws.subscribe('onError', (message) => {
          setError(message.error || 'Connection error');
        });

        await ws.connect();
        wsRef.current = ws;
      } catch (err) {
        setError(err.message || 'Failed to initialize editor');
      } finally {
        setLoading(false);
      }
    };

    initializeEditor();

    return () => {
      if (wsRef.current) {
        wsRef.current.sendLeave();
        wsRef.current.disconnect();
      }
    };
  }, [documentId, sessionId, user]);

  const sendOperation = (operationType, position, contentValue, data) => {
    if (wsRef.current?.isConnected()) {
      wsRef.current.sendEdit(operationType, position, contentValue, data);
      if (editorRef.current) {
        wsRef.current.sendCursor(getCursorOffset(editorRef.current));
      }
    }
  };

  const handleInput = () => {
    if (!editorRef.current || !syncReady) {
      if (editorRef.current && editorRef.current.innerHTML !== content) {
        editorRef.current.innerHTML = content || '';
      }
      return;
    }

    const previousSequence = cloneSequence(sequenceRef.current);
    const previousText = sequenceToPlainText(previousSequence);
    const nextText = htmlToPlainText(editorRef.current.innerHTML);

    const prefixLength = sharedPrefixLength(previousText, nextText);
    const suffixLength = sharedSuffixLength(previousText, nextText, prefixLength);
    const removedText = previousText.slice(prefixLength, previousText.length - suffixLength);
    const addedText = nextText.slice(prefixLength, nextText.length - suffixLength);

    if (!removedText && !addedText) {
      setContent(renderSequenceToHtml(previousSequence));
      return;
    }

    let nextSequence = cloneSequence(previousSequence);

    if (removedText) {
      const deletedItems = nextSequence.slice(prefixLength, prefixLength + removedText.length);
      const deletedIds = deletedItems.map((item) => item.fractionIndex);
      nextSequence = removeItemsFromSequence(nextSequence, deletedIds);
      sendOperation('DELETE', prefixLength, String(removedText.length), { itemIds: deletedIds });
    }

    if (addedText) {
      const currentStyle = {
        ...typingStyleRef.current,
        ...getEditorFormattingState()
      };
      const beforeKey = prefixLength > 0 ? nextSequence[prefixLength - 1]?.fractionIndex ?? null : null;
      const afterKey = prefixLength < nextSequence.length ? nextSequence[prefixLength]?.fractionIndex ?? null : null;
      const keys = generateNKeysBetween(beforeKey, afterKey, addedText.length);
      const items = addedText.split('').map((character, index) => ({
        value: character,
        fractionIndex: keys[index],
        bold: Boolean(currentStyle.bold),
        italic: Boolean(currentStyle.italic),
        underline: Boolean(currentStyle.underline)
      }));
      nextSequence = insertItemsIntoSequence(nextSequence, items);
      sendOperation('INSERT', prefixLength, addedText, { items });
    }

    updateContentFromSequence(nextSequence, {
      start: prefixLength + addedText.length,
      end: prefixLength + addedText.length
    });
  };

  const applyFormatting = (command) => {
    if (!editorRef.current) {
      return;
    }

    editorRef.current.focus();
    const selection = getSelectionOffsets(editorRef.current);

    if (selection.start === selection.end) {
      typingStyleRef.current = {
        ...typingStyleRef.current,
        [command]: !typingStyleRef.current[command]
      };
      return;
    }

    const selectedItems = sequenceRef.current.slice(selection.start, selection.end);
    if (selectedItems.length === 0) {
      return;
    }

    const enableStyle = !selectedItems.every((item) => Boolean(item[command]));
    const styles = { [command]: enableStyle };
    const itemIds = selectedItems.map((item) => item.fractionIndex);
    const nextSequence = applyStyleToSequence(sequenceRef.current, itemIds, styles);

    typingStyleRef.current = {
      ...typingStyleRef.current,
      [command]: enableStyle
    };

    updateContentFromSequence(nextSequence, selection);
    sendOperation('STYLE', selection.start, String(itemIds.length), { itemIds, styles });
  };

  const handleSelectionChange = () => {
    if (editorRef.current) {
      typingStyleRef.current = {
        ...typingStyleRef.current,
        ...getEditorFormattingState()
      };
    }

    if (wsRef.current?.isConnected() && editorRef.current) {
      wsRef.current.sendCursor(getCursorOffset(editorRef.current));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading document...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar user={user} sessionId={sessionId} onBack={onBack} onLeave={onLeave} />

      <div className="flex-1 flex gap-4 p-4 max-w-7xl mx-auto w-full">
        <div className="flex-1">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden h-full flex flex-col">
            <div className="p-4 border-b border-gray-200 bg-gray-50">
              <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
              <p className="text-sm text-gray-600 mt-1">
                <span className={wsConnected ? 'text-green-600' : 'text-red-600'}>
                  {wsConnected ? 'Connected' : 'Disconnected'}
                </span>
              </p>
              {!syncReady && (
                <p className="text-xs text-amber-600 mt-1">
                  Syncing latest document state...
                </p>
              )}
              <div className="mt-4 flex gap-2">
                <ToolbarButton label="B" command="bold" onClick={applyFormatting} />
                <ToolbarButton label="I" command="italic" onClick={applyFormatting} />
                <ToolbarButton label="U" command="underline" onClick={applyFormatting} />
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border-b border-red-200">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <div className="relative flex-1 overflow-hidden">
              <div
                ref={editorRef}
                contentEditable={syncReady}
                suppressContentEditableWarning
                onInput={handleInput}
                onClick={handleSelectionChange}
                onKeyUp={handleSelectionChange}
                onMouseUp={handleSelectionChange}
                onScroll={(event) => {
                  setEditorScroll({
                    top: event.currentTarget.scrollTop,
                    left: event.currentTarget.scrollLeft
                  });
                }}
                className="editor-surface h-full overflow-auto p-4 font-mono text-sm text-gray-900 focus:outline-none"
                aria-disabled={!syncReady}
              />
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                {remoteCursorDecorations.map((cursor) => (
                  <div
                    key={cursor.userId}
                    className="remote-cursor"
                    style={{
                      left: `${cursor.x}px`,
                      top: `${cursor.y}px`
                    }}
                  >
                    <div
                      className="remote-cursor-label"
                      style={{ backgroundColor: cursor.color || '#2563eb' }}
                    >
                      {cursor.userName}
                    </div>
                    <div
                      className="remote-cursor-caret"
                      style={{
                        backgroundColor: cursor.color || '#2563eb',
                        height: `${cursor.lineHeight}px`
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <ActiveUsersPanel users={activeUsers} currentUserId={realtimeClientIdRef.current} />
      </div>
    </div>
  );
};

export default Editor;
