package com.lams.appointments.service;

import static org.springframework.data.mongodb.core.query.Criteria.where;
import static org.springframework.data.mongodb.core.query.Query.query;

import com.lams.appointments.dto.DtoMapper;
import com.lams.appointments.dto.LoginRequest;
import com.lams.appointments.dto.LoginResponse;
import com.lams.appointments.dto.MessageResponse;
import com.lams.appointments.dto.RegisterRequest;
import com.lams.appointments.dto.ResetPasswordRequest;
import com.lams.appointments.exception.ApiException;
import com.lams.appointments.model.AppUser;
import com.lams.appointments.model.AuthToken;
import com.lams.appointments.model.Role;
import com.lams.appointments.model.TokenType;
import com.lams.appointments.repository.UserRepository;
import com.lams.appointments.security.JwtService;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final DtoMapper mapper;
    private final AuditService audit;
    private final TokenService tokens;
    private final MailService mail;
    private final SequenceService sequences;
    private final LoginAttemptService attempts;
    private final MongoTemplate mongo;
    private final String frontendUrl;
    private final String dummyHash;

    public AuthService(UserRepository userRepo, PasswordEncoder encoder, JwtService jwt, DtoMapper mapper,
                       AuditService audit, TokenService tokens, MailService mail, SequenceService sequences,
                       LoginAttemptService attempts, MongoTemplate mongo,
                       @Value("${app.frontend-url}") String frontendUrl) {
        this.userRepo = userRepo;
        this.encoder = encoder;
        this.jwt = jwt;
        this.mapper = mapper;
        this.audit = audit;
        this.tokens = tokens;
        this.mail = mail;
        this.sequences = sequences;
        this.attempts = attempts;
        this.mongo = mongo;
        this.frontendUrl = frontendUrl.endsWith("/") ? frontendUrl.substring(0, frontendUrl.length() - 1) : frontendUrl;
        // Email eka nathi welawathe BCrypt time ekama spend karanna (timing attack walin ahuwenna)
        this.dummyHash = encoder.encode("not-a-real-password");
    }

    // ---------------------------------------------------------------- registration + email verification

    public MessageResponse register(RegisterRequest req) {
        String email = Emails.normalize(req.email());
        if (userRepo.existsByEmail(email)) {
            throw ApiException.conflict("An account with this email already exists.");
        }
        String studentNumber = req.studentNumber().trim();
        if (userRepo.existsByStudentNumber(studentNumber)) {
            throw ApiException.conflict("This student number is already registered.");
        }

        AppUser user = new AppUser();
        user.setId(sequences.next("users"));
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(req.password()));
        user.setRole(Role.STUDENT);                 // self-register karanna puluwan STUDENT witharai
        user.setDepartment(req.department().trim());
        user.setStudentNumber(studentNumber);
        user.setStudyYear(req.studyYear());
        user.setPhone(req.phone() == null ? null : req.phone().trim());
        user.setActive(true);
        user.setEmailVerified(false);
        userRepo.insert(user);

        sendVerificationEmail(user);
        audit.record(user, "STUDENT_REGISTERED", "email=" + email);
        return new MessageResponse("Registration successful. Please check your email to verify your account.");
    }

    public MessageResponse verifyEmail(String token) {
        AuthToken used = tokens.consume(token, TokenType.EMAIL_VERIFICATION);
        AppUser user = userRepo.findById(used.getUserId())
                .orElseThrow(() -> ApiException.badRequest("This link is invalid or has expired."));
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            userRepo.save(user);
            audit.record(user, "EMAIL_VERIFIED", "email=" + user.getEmail());
        }
        return new MessageResponse("Email verified. You can now sign in.");
    }

    // Hama welawema ekama answer eka (email eka register wela thiyenawada kiyala therum ganna bari wenna)
    public MessageResponse resendVerification(String rawEmail) {
        userRepo.findByEmail(Emails.normalize(rawEmail))
                .filter(u -> u.isActive() && !u.isEmailVerified())
                .ifPresent(this::sendVerificationEmail);
        return new MessageResponse("If that account exists and is not yet verified, a new verification email has been sent.");
    }

    // ---------------------------------------------------------------- login / logout

    public LoginResponse login(LoginRequest req) {
        String email = Emails.normalize(req.email());
        attempts.assertNotLocked(email);

        AppUser user = userRepo.findByEmail(email).orElse(null);
        boolean passwordOk = encoder.matches(req.password(), user != null ? user.getPasswordHash() : dummyHash);
        if (user == null || !passwordOk) {
            attempts.recordFailure(email);
            throw ApiException.unauthorized("Invalid email or password.");
        }
        // Password hari nisa dan puluwan hethuwa kiyanna
        if (!user.isActive()) {
            throw ApiException.forbidden("This account has been deactivated. Please contact the administrator.");
        }
        if (!user.isEmailVerified()) {
            throw ApiException.forbidden("Please verify your email address before signing in.");
        }
        attempts.recordSuccess(email);
        audit.record(user, "LOGIN", "Successful sign-in");
        return new LoginResponse(mapper.toUser(user), jwt.generateToken(user));
    }

    // Stateless JWT logout: tokenVersion eka +1 karanawa, ethakota kalin dena okkoma token reject wenawa
    public void logout(AppUser user) {
        mongo.updateFirst(query(where("_id").is(user.getId())), new Update().inc("tokenVersion", 1), AppUser.class);
        audit.record(user, "LOGOUT", "Sessions invalidated");
    }

    // ---------------------------------------------------------------- password reset

    public MessageResponse forgotPassword(String rawEmail) {
        userRepo.findByEmail(Emails.normalize(rawEmail))
                .filter(AppUser::isActive)
                .ifPresent(user -> {
                    String token = tokens.issue(user.getId(), TokenType.PASSWORD_RESET, Duration.ofMinutes(30));
                    mail.send(user.getEmail(), "Reset your LAMS password",
                            "Hello " + user.getName() + ",\n\nUse this link to choose a new password (valid for 30 minutes):\n"
                                    + frontendUrl + "/reset-password?token=" + token
                                    + "\n\nIf you did not request this, you can ignore this email.");
                });
        return new MessageResponse("If that account exists, a password reset email has been sent.");
    }

    public MessageResponse resetPassword(ResetPasswordRequest req) {
        AuthToken used = tokens.consume(req.token(), TokenType.PASSWORD_RESET);
        AppUser user = userRepo.findById(used.getUserId())
                .orElseThrow(() -> ApiException.badRequest("This link is invalid or has expired."));
        user.setPasswordHash(encoder.encode(req.newPassword()));
        user.setEmailVerified(true);                              // mailbox eka thamai nisa verified
        user.setTokenVersion(user.getTokenVersion() + 1);         // existing sessions okkoma logout
        userRepo.save(user);
        attempts.recordSuccess(user.getEmail());
        audit.record(user, "PASSWORD_RESET", "Password changed via reset link");
        return new MessageResponse("Password updated. You can now sign in with your new password.");
    }

    // ---------------------------------------------------------------- helpers

    private void sendVerificationEmail(AppUser user) {
        String token = tokens.issue(user.getId(), TokenType.EMAIL_VERIFICATION, Duration.ofHours(24));
        mail.send(user.getEmail(), "Verify your LAMS account",
                "Hello " + user.getName() + ",\n\nPlease verify your email address (link valid for 24 hours):\n"
                        + frontendUrl + "/verify-email?token=" + token
                        + "\n\nIf you did not create this account, you can ignore this email.");
    }
}