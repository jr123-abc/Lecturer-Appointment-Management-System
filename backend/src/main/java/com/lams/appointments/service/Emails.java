package com.lams.appointments.service;

import java.util.Locale;

public final class Emails {
    private Emails() {
    }

    // Emails hama welawema trim + lower-case karala store/compare karanawa
    public static String normalize(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}