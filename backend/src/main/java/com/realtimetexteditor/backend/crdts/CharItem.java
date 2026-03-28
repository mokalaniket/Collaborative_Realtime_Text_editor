package com.realtimetexteditor.backend.crdts;

public class CharItem {
    public String value;
    public String fractionIndex;
    public boolean bold;
    public boolean italic;
    public boolean underline;

    public CharItem(String value, String fractionIndex, boolean bold, boolean italic, boolean underline) {
        this.value = value;
        this.fractionIndex = fractionIndex;
        this.bold = bold;
        this.italic = italic;
        this.underline = underline;
    }

}

