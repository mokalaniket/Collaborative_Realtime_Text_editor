package com.realtimetexteditor.backend.crdts;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class ManagerOfCRDTS {
    private Map<String, CRDTS> map;
    private static ManagerOfCRDTS instance = null;

    public ManagerOfCRDTS() {
        this.map = new HashMap<>();
    }

    public static ManagerOfCRDTS getInstance() {
        if (instance == null) {
            instance = new ManagerOfCRDTS();
        }
        return instance;
    }

    public void addCRDTS(String key, String content) {
        if (this.map.containsKey(key)) {

            return;
        }

        CRDTS crdts = new CRDTS();

        crdts.ConvertTextIntoSeq(content);

        this.map.put(key, crdts);

    }

    public void ensureCRDTS(String key, String content) {
        if (this.map.containsKey(key)) {
            return;
        }
        addCRDTS(key, content);
    }

    public void updateCRDTS(String key, String content) {

        CRDTS crdts = new CRDTS();

        crdts.ConvertTextIntoSeq(content);

        this.map.put(key, crdts);

    }

    public void insertText(String key, int position, String text) {
        ensureCRDTS(key, "");
        this.map.get(key).insertTextAt(position, text);
    }

    public void deleteText(String key, int position, int length) {
        ensureCRDTS(key, "");
        this.map.get(key).deleteRange(position, length);
    }

    public void insert(String key, CharItem temp) {
        this.map.get(key).insertInCrdts(temp);
    }

    public void insertItems(String key, List<CharItem> items) {
        ensureCRDTS(key, "");
        if (items == null) {
            return;
        }
        for (CharItem item : items) {
            this.map.get(key).insertInCrdts(item);
        }
    }

    public CRDTS geCrdts(String key) {
        return this.map.get(key);
    }

    public boolean checkMap(String key) {
        return this.map.containsKey(key);
    }

    public void delete(String key, CharItem temp) {
        this.map.get(key).deleteInCrdts(temp);
    }

    public void deleteByIds(String key, Set<String> ids) {
        if (!this.map.containsKey(key)) {
            return;
        }
        this.map.get(key).deleteByIds(ids);
    }

    public void update(String key, CharItem oldItem, CharItem newItem) {
        if (this.map.containsKey(key)) {
            this.map.get(key).updateInCrdts(oldItem, newItem);
        }
    }

    public void updateStyle(String key, String fractionIndex, Boolean bold, Boolean italic, Boolean underline) {
        if (!this.map.containsKey(key)) {
            return;
        }
        this.map.get(key).updateStyle(fractionIndex, bold, italic, underline);
    }

    public String SavedInDB(String key) {

        String content = this.map.get(key).convertSeqIntoText();

        return content;
    }

    public String getContent(String key) {
        if (!this.map.containsKey(key)) {
            return "";
        }
        return this.map.get(key).convertSeqIntoText();
    }

    public List<CharItem> snapshot(String key) {
        if (!this.map.containsKey(key)) {
            return List.of();
        }
        return this.map.get(key).snapshot();
    }
}

