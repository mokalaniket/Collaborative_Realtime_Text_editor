package com.realtimetexteditor.backend.crdts;

import java.util.ArrayList;

import java.util.List;
import java.util.Set;

public class CRDTS {

    public List<CharItem> sequence;

    public CRDTS() {
        this.sequence = new ArrayList<>();
    }

    public CharItem search(String id) {
        for (CharItem item : this.sequence) {
            if (item.fractionIndex.equals(id)) {
                return item;
            }
        }
        return null;
    }

    public void ConvertTextIntoSeq(String content) {
        this.sequence.clear();
        boolean bold = false;
        boolean italic = false;
        boolean underline = false;
        String prevKey = "";
        try {
            prevKey = FractionalIndexing.generateKeyBetween(null, null,
                    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
        } catch (Exception e) {
            // Handle exception
            System.out.println("An error occurred: " + e.getMessage());
        }
        synchronized (sequence) {
            for (int i = 0; i < content.length(); i++) {
                if (i + 8 < content.length() && content.substring(i, i + 8).equals("<strong>")) {
                    bold = true;
                    i += 7;
                    continue;
                }
                if (i + 3 < content.length() && content.substring(i, i + 3).equals("<b>")) {
                    bold = true;
                    i += 2;
                    continue;
                }
                if (i + 9 < content.length() && content.substring(i, i + 9).equals("</strong>")) {
                    bold = false;
                    i += 8;
                    continue;
                }
                if (i + 4 < content.length() && content.substring(i, i + 4).equals("</b>")) {
                    bold = false;
                    i += 3;
                    continue;
                }
                if (i + 4 < content.length() && content.substring(i, i + 4).equals("<em>")) {
                    italic = true;
                    i += 3;
                    continue;
                }
                if (i + 2 < content.length() && content.substring(i, i + 2).equals("<i>")) {
                    italic = true;
                    i += 2;
                    continue;
                }
                if (i + 5 < content.length() && content.substring(i, i + 5).equals("</em>")) {
                    italic = false;
                    i += 4;
                    continue;
                }
                if (i + 3 < content.length() && content.substring(i, i + 3).equals("</i>")) {
                    italic = false;
                    i += 3;
                    continue;
                }
                if (i + 2 < content.length() && content.substring(i, i + 2).equals("<u>")) {
                    underline = true;
                    i += 2;
                    continue;
                }
                if (i + 3 < content.length() && content.substring(i, i + 3).equals("</u>")) {
                    underline = false;
                    i += 3;
                    continue;
                }
                if (i + 3 < content.length() && content.substring(i, i + 3).equals("<p>")) {
                    i += 2;
                    continue;
                }
                if (i + 5 < content.length() && content.substring(i, i + 5).equals("<div>")) {
                    i += 4;
                    continue;
                }
                if (i + 4 < content.length() && content.substring(i, i + 4).equals("</p>")) {
                    i += 3;
                    CharItem item = new CharItem("\n", prevKey, bold, italic, underline);
                    this.sequence.add(item);
                    try {
                        prevKey = FractionalIndexing.generateKeyBetween(prevKey, null,
                                "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
                    } catch (Exception e) {
                        // Handle exception
                        System.out.println("An error occurred: " + e.getMessage());
                    }
                    continue;
                }
                if (i + 5 < content.length() && content.substring(i, i + 5).equals("</div>")) {
                    i += 5 - 1;
                    CharItem item = new CharItem("\n", prevKey, bold, italic, underline);
                    this.sequence.add(item);
                    try {
                        prevKey = FractionalIndexing.generateKeyBetween(prevKey, null,
                                "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
                    } catch (Exception e) {
                        System.out.println("An error occurred: " + e.getMessage());
                    }
                    continue;
                }
                if ((i + 4 < content.length() && content.substring(i, i + 4).equals("<br>"))
                        || (i + 5 < content.length() && content.substring(i, i + 5).equals("<br/>"))
                        || (i + 6 < content.length() && content.substring(i, i + 6).equals("<br />"))) {
                    if (content.startsWith("<br />", i)) {
                        i += 5;
                    } else if (content.startsWith("<br/>", i)) {
                        i += 4;
                    } else {
                        i += 3;
                    }
                    CharItem item = new CharItem("\n", prevKey, bold, italic, underline);
                    this.sequence.add(item);
                    try {
                        prevKey = FractionalIndexing.generateKeyBetween(prevKey, null,
                                "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
                    } catch (Exception e) {
                        // Handle exception
                        System.out.println("An error occurred: " + e.getMessage());
                    }
                    continue;
                }
                if (content.charAt(i) == '<') {
                    int tagEnd = content.indexOf('>', i);
                    if (tagEnd != -1) {
                        i = tagEnd;
                        continue;
                    }
                }
                CharItem item = new CharItem(String.valueOf(content.charAt(i)), prevKey, bold, italic, underline);
                this.sequence.add(item);
                try {
                    prevKey = FractionalIndexing.generateKeyBetween(prevKey, null,
                            "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");
                } catch (Exception e) {
                    // Handle exception
                    System.out.println("An error occurred: " + e.getMessage());
                }
            }
        }
    }

    public String convertSeqIntoText() {
        StringBuilder content = new StringBuilder();
        boolean bold = false;
        boolean italic = false;
        boolean underline = false;

        for (CharItem item : this.sequence) {
            if (item.bold && !bold) {
                content.append("<strong>");
                bold = true;
            } else if (!item.bold && bold) {
                content.append("</strong>");
                bold = false;
            }

            if (item.italic && !italic) {
                content.append("<em>");
                italic = true;
            } else if (!item.italic && italic) {
                content.append("</em>");
                italic = false;
            }

            if (item.underline && !underline) {
                content.append("<u>");
                underline = true;
            } else if (!item.underline && underline) {
                content.append("</u>");
                underline = false;
            }

            if (item.value.equals("\n")) {
                if (bold) {
                    content.append("</strong>");
                    bold = false;
                }
                if (italic) {
                    content.append("</em>");
                    italic = false;
                }
                if (underline) {
                    content.append("</u>");
                    underline = false;
                }
                content.append("<br>");
            } else {

                content.append(escapeHtml(item.value));
            }
        }

        if (bold) {
            content.append("</strong>");
        }
        if (italic) {
            content.append("</em>");
        }
        if (underline) {
            content.append("</u>");
        }

        return content.toString();
    }

    private String escapeHtml(String value) {
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;");
    }

    private int getFirstIndex(String fractionIndex) {
        // get first index in the sequence where the fractionalIndex is greater than the
        // index
        int startIndx = 0;
        int endIndx = this.sequence.size() - 1;
        int midIndx;
        while (startIndx <= endIndx) {
            midIndx = (startIndx + endIndx) / 2;
            if (this.sequence.get(midIndx).fractionIndex.compareTo(fractionIndex) <= 0) {
                startIndx = midIndx + 1;
            } else {
                endIndx = midIndx - 1;
            }
        }
        // return negative one if the fractionIndex is greater than all of them
        return startIndx < this.sequence.size() ? startIndx : -1;
    }

    public void insertInCrdts(CharItem item) {

        int indx = getFirstIndex(item.fractionIndex);

        if (indx == -1) {
            this.sequence.add(item);
            return;
        }
        System.out.println("Item value: " + item.value);
        this.sequence.add(indx, item);
    }

    public int size() {
        return this.sequence.size();
    }

    public CharItem getItemAt(int index) {
        if (index < 0 || index >= this.sequence.size()) {
            return null;
        }
        return this.sequence.get(index);
    }

    public void insertTextAt(int position, String text) {
        if (text == null || text.isEmpty()) {
            return;
        }

        int safePosition = Math.max(0, Math.min(position, this.sequence.size()));
        CharItem template = null;
        if (safePosition > 0) {
            template = this.sequence.get(safePosition - 1);
        } else if (safePosition < this.sequence.size()) {
            template = this.sequence.get(safePosition);
        }

        String beforeKey = safePosition > 0 ? this.sequence.get(safePosition - 1).fractionIndex : null;
        String afterKey = safePosition < this.sequence.size() ? this.sequence.get(safePosition).fractionIndex : null;

        try {
            String[] keys = FractionalIndexing.generateNKeysBetween(
                    beforeKey,
                    afterKey,
                    text.length(),
                    FractionalIndexing.BASE_62_DIGITS
            );

            boolean bold = template != null && template.bold;
            boolean italic = template != null && template.italic;
            boolean underline = template != null && template.underline;

            for (int index = 0; index < text.length(); index++) {
                insertInCrdts(new CharItem(String.valueOf(text.charAt(index)), keys[index], bold, italic, underline));
            }
        } catch (Exception e) {
            throw new RuntimeException("Failed to insert into CRDT sequence", e);
        }
    }

    public void deleteRange(int position, int length) {
        if (length <= 0 || this.sequence.isEmpty()) {
            return;
        }

        int safePosition = Math.max(0, Math.min(position, this.sequence.size()));
        int endExclusive = Math.max(safePosition, Math.min(safePosition + length, this.sequence.size()));

        for (int index = endExclusive - 1; index >= safePosition; index--) {
            this.sequence.remove(index);
        }
    }

    public void updateInCrdts(CharItem oldItem, CharItem newItem) {
        int index = this.sequence.indexOf(oldItem);
        if (index != -1) {
            this.sequence.set(index, newItem);
        }
    }

    public void updateStyle(String fractionIndex, Boolean bold, Boolean italic, Boolean underline) {
        CharItem existing = search(fractionIndex);
        if (existing == null) {
            return;
        }

        existing.bold = bold != null ? bold : existing.bold;
        existing.italic = italic != null ? italic : existing.italic;
        existing.underline = underline != null ? underline : existing.underline;
    }

    public int getDeleteIndex(String fractionIndex) {
        int startIndx = 0;
        int endIndx = this.sequence.size() - 1;
        int midIndx;
        while (startIndx <= endIndx) {
            midIndx = (startIndx + endIndx) / 2;

            if (this.sequence.get(midIndx).fractionIndex.equals(fractionIndex)) {
                return midIndx;
            }

            if (this.sequence.get(midIndx).fractionIndex.compareTo(fractionIndex) < 0) {
                startIndx = midIndx + 1;
            } else {
                endIndx = midIndx - 1;
            }
        }
        return -1; // the fractionIndex is not in the sequence
    }

    public void deleteInCrdts(CharItem item) {
        int indx = getDeleteIndex(item.fractionIndex);

        if (indx != -1) {
            this.sequence.remove(indx);
        }
    }

    public void deleteByIds(Set<String> fractionIndexes) {
        if (fractionIndexes == null || fractionIndexes.isEmpty()) {
            return;
        }
        this.sequence.removeIf(item -> fractionIndexes.contains(item.fractionIndex));
    }

    public List<CharItem> snapshot() {
        return new ArrayList<>(this.sequence);
    }
}

