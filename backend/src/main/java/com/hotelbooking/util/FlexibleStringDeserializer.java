package com.hotelbooking.util;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/**
 * Accepts either a JSON string or a JSON array of strings and normalizes the
 * value into a single comma-separated string. This keeps the API compatible
 * with clients that send amenities/facilities as arrays (the StayEase React
 * frontend) while supporting plain strings for other consumers.
 */
public class FlexibleStringDeserializer extends JsonDeserializer<String> {

    @Override
    public String deserialize(JsonParser parser, DeserializationContext context) throws IOException {
        JsonToken token = parser.currentToken();

        if (token == JsonToken.VALUE_NULL) {
            return null;
        }

        if (token == JsonToken.START_ARRAY) {
            List<String> values = new ArrayList<>();
            while (parser.nextToken() != JsonToken.END_ARRAY) {
                String value = parser.getValueAsString();
                if (value != null && !value.isBlank()) {
                    values.add(value.trim());
                }
            }
            return String.join(", ", values);
        }

        return parser.getValueAsString();
    }
}
