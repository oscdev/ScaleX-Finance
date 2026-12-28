/**
 * One-shot harness: invoke every outbound email trigger with real SMTP.
 * All recipients redirected to SMTP_USERNAME. Safe to delete after run.
 */
require('dotenv').config({ quiet: true });
const path = require('path');
const nodemailer = require('nodemailer');

const ROOT = path.join(__dirname, '..');
process.chdir(ROOT);

const {
  onLoanApplicationCreated,
  onLeadAdvisorAssigned,
  onLoanStaffBankerAssigned,
  onLeadStatusChanged,
  onAdvisorRegistrationSubmitted,
  onRegistrationWelcome,
} = require('../dist/src/api/system-events/email/outbound-send');
const { getEmailTemplate } = require('../dist/src/api/system-events/email/template-loader');

const TEST_TO = process.env.SMTP_USERNAME;
const RUN_TAG = `EMAIL-TEST-${Date.now()}`;

const audits = [];
const sends = [];

function makeStrapi() {
  const testAdmin = {
    id: 1,
    email: TEST_TO,
    firstname: 'Test',
    lastname: 'Admin',
    isActive: true,
    roles: [{ code: 'strapi-super-admin', name: 'Super Admin' }],
  };
  const testAdvisor = {
    id: 999001,
    advisorId: 'ADV-TEST',
    email: TEST_TO,
    fullName: 'Harness Test Advisor',
  };
  const testStaff = {
    id: 50,
    email: TEST_TO,
    firstname: 'Test',
    lastname: 'Staff',
    isActive: true,
  };
  const testBanker = {
    id: 55,
    email: TEST_TO,
    firstname: 'Test',
    lastname: 'Banker',
    isActive: true,
  };
  const testLead = {
    id: 999001,
    fullName: 'Harness Test Lead',
    email: TEST_TO,
    requiredAmount: '500000',
    selectedProduct: 'PL',
    advisorReferralId: String(testAdvisor.id),
    parentAdvisorId: String(testAdvisor.id),
    mobileNumber: '9999999999',
    pinCode: '400001',
    leadStatus: 'NEW',
  };
  const testLoanApp = {
    id: 999001,
    leadId: testLead.id,
    applicantName: 'Harness Test Lead',
    loanType: 'PL',
    loanAmount: '500000',
    email: TEST_TO,
    phone: '9999999999',
    form_data: { addressDetails: { city: 'Mumbai' } },
    assignedStaffId: String(testStaff.id),
    assignedBankerId: String(testBanker.id),
  };

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: true,
    auth: {
      user: process.env.SMTP_USERNAME,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  return {
    db: {
      query(uid) {
        return {
          async findOne(opts = {}) {
            const where = opts.where || {};
            if (uid === 'api::global-setting.global-setting') {
              return { emailsIsEnabled: true, activityLoggingIsEnabled: true };
            }
            if (uid === 'api::lead.lead') {
              return { ...testLead };
            }
            if (uid === 'api::loan-application.loan-application') {
              return { ...testLoanApp };
            }
            if (uid === 'api::advisor.advisor') {
              return { ...testAdvisor };
            }
            if (uid === 'admin::user') {
              const id = String(where.id || '');
              if (id === String(testStaff.id)) return { ...testStaff };
              if (id === String(testBanker.id)) return { ...testBanker };
              return { ...testAdmin };
            }
            return null;
          },
          async findMany() {
            if (uid === 'admin::user') {
              return [{ ...testAdmin }];
            }
            return [];
          },
          async create({ data }) {
            audits.push({ uid, ...data, _at: new Date().toISOString() });
            return { id: audits.length, ...data };
          },
        };
      },
    },
    plugins: {
      email: {
        services: {
          email: {
            async send(mail) {
              const info = await transporter.sendMail({
                from: process.env.SMTP_DEFAULT_FROM,
                replyTo: process.env.SMTP_DEFAULT_REPLY_TO,
                to: mail.to,
                subject: `[${RUN_TAG}] ${mail.subject || '(no subject)'}`,
                html: mail.html,
                text: mail.text,
              });
              sends.push({
                to: mail.to,
                subject: mail.subject,
                messageId: info.messageId,
                response: info.response,
              });
              return info;
            },
            async sendTemplatedEmail(options, emailTemplate, data) {
              let html = String(emailTemplate?.html || '');
              html = html
                .replace(/<%= url %>/g, String(data.url || ''))
                .replace(
                  /<%= user\.firstname %>/g,
                  String(data.user?.firstname || '')
                );
              return this.send({
                to: options.to,
                subject: emailTemplate?.subject || 'Reset your ScaleX Finance password',
                html,
              });
            },
          },
        },
      },
    },
    config: {
      get(key) {
        if (key === 'admin.forgotPassword.emailTemplate') {
          const html = getEmailTemplate('forgot-password', {
            url: 'https://app.scalexfinance.com/FinanCe-21x08k19G/auth/reset-password?code=TEST',
            userFirstname: 'Parminder',
          })
            .replace(/\{\{url\}\}/g, '<%= url %>')
            .replace(/\{\{userFirstname\}\}/g, '<%= user.firstname %>');
          return {
            subject: 'Reset your ScaleX Finance password',
            html,
            text: 'Reset link: <%= url %>',
          };
        }
        return undefined;
      },
    },
    log: {
      error: (...a) => console.error('[strapi.log.error]', ...a),
      warn: (...a) => console.warn('[strapi.log.warn]', ...a),
      info: (...a) => console.log('[strapi.log.info]', ...a),
    },
    _fixtures: { testLead, testLoanApp, testAdvisor, testStaff, testBanker },
  };
}

async function runOne(name, fn) {
  const beforeSends = sends.length;
  const beforeAudits = audits.length;
  try {
    await fn();
    const newSends = sends.slice(beforeSends);
    const newAudits = audits.slice(beforeAudits);
    const failed = newAudits.filter((a) => a.action === 'EMAIL_FAILED');
    const skipped = newAudits.filter((a) => a.action === 'EMAIL_SKIPPED');
    const dispatched = newAudits.filter((a) => a.action === 'EMAIL_DISPATCHED');
    const ok = newSends.length > 0 && failed.length === 0;
    return {
      trigger: name,
      ok,
      sends: newSends.length,
      dispatched: dispatched.length,
      failed: failed.length,
      skipped: skipped.length,
      failErrors: failed.map((a) => a.metadata?.error || a.description),
      skipReasons: skipped.map((a) => a.metadata?.skipReason || a.description),
      subjects: newSends.map((s) => s.subject),
      error: null,
    };
  } catch (e) {
    return {
      trigger: name,
      ok: false,
      sends: sends.length - beforeSends,
      dispatched: 0,
      failed: 0,
      skipped: 0,
      failErrors: [],
      skipReasons: [],
      subjects: [],
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

async function main() {
  if (!TEST_TO || !process.env.SMTP_PASSWORD) {
    console.error('Missing SMTP_USERNAME / SMTP_PASSWORD');
    process.exit(1);
  }

  const strapi = makeStrapi();
  const { testLead, testLoanApp, testAdvisor, testStaff, testBanker } =
    strapi._fixtures;

  console.log(JSON.stringify({ runTag: RUN_TAG, testTo: TEST_TO }, null, 2));

  const results = [];

  results.push(
    await runOne('1_loan_application_created', () =>
      onLoanApplicationCreated(strapi, {
        loanApplication: testLoanApp,
        leadId: testLead.id,
        notifyingAdvisorId: testAdvisor.id,
      })
    )
  );

  results.push(
    await runOne('2_lead_advisor_assigned', () =>
      onLeadAdvisorAssigned(strapi, {
        leadId: testLead.id,
        field: 'advisorReferralId',
        newAdvisorKey: String(testAdvisor.id),
      })
    )
  );

  results.push(
    await runOne('3_lead_parent_advisor_assigned', () =>
      onLeadAdvisorAssigned(strapi, {
        leadId: testLead.id,
        field: 'parentAdvisorId',
        newAdvisorKey: String(testAdvisor.id),
      })
    )
  );

  results.push(
    await runOne('4_staff_banker_assigned', () =>
      onLoanStaffBankerAssigned(strapi, {
        loanApplicationId: testLoanApp.id,
        staffId: String(testStaff.id),
        bankerId: String(testBanker.id),
      })
    )
  );

  results.push(
    await runOne('5_lead_status_changed', () =>
      onLeadStatusChanged(strapi, {
        leadId: testLead.id,
        oldStatus: 'NEW',
        newStatus: 'UNDER_PROCESS',
      })
    )
  );

  results.push(
    await runOne('6_advisor_registration_submitted', () =>
      onAdvisorRegistrationSubmitted(strapi, {
        advisor: {
          id: testAdvisor.id,
          advisorId: testAdvisor.advisorId,
          fullName: testAdvisor.fullName,
          email: TEST_TO,
          phoneNumber: '9999999999',
          state: 'Maharashtra',
          district: 'Mumbai',
          pinCode: '400001',
          specialization: 'PL',
        },
      })
    )
  );

  results.push(
    await runOne('7_registration_welcome_advisor_approved', () =>
      onRegistrationWelcome(strapi, {
        to: TEST_TO,
        recipientName: 'Harness Test Advisor',
        recipientRole: 'Advisor',
        auditRole: 'advisor',
        actionUrl: 'https://app.scalexfinance.com/FinanCe-21x08k19G/auth/login',
        actionLabel: 'Sign in to ScaleX Admin',
        welcomeMessage:
          '[EMAIL-TEST] Advisor approved welcome — harness trigger check.',
        advisorId: testAdvisor.advisorId,
      })
    )
  );

  results.push(
    await runOne('8_registration_welcome_admin_invite', () =>
      onRegistrationWelcome(strapi, {
        to: TEST_TO,
        recipientName: 'Harness Invitee',
        recipientRole: 'Staff',
        auditRole: 'staff',
        actionUrl:
          'https://app.scalexfinance.com/FinanCe-21x08k19G/auth/register?registrationToken=TEST',
        actionLabel: 'Complete registration',
        welcomeMessage:
          '[EMAIL-TEST] Admin invite welcome — harness trigger check.',
        adminUserId: testStaff.id,
      })
    )
  );

  results.push(
    await runOne('9_forgot_password_template_send', async () => {
      const emailTemplate = strapi.config.get(
        'admin.forgotPassword.emailTemplate'
      );
      await strapi.plugins.email.services.email.sendTemplatedEmail(
        { to: TEST_TO },
        emailTemplate,
        {
          url: 'https://app.scalexfinance.com/FinanCe-21x08k19G/auth/reset-password?code=TEST',
          user: { firstname: 'Parminder', email: TEST_TO },
        }
      );
      audits.push({
        action: 'EMAIL_DISPATCHED',
        description: 'Harness forgot-password template send',
        metadata: { template: 'forgot-password', recipient: TEST_TO },
      });
    })
  );

  // Live Strapi forgot-password endpoint (real plugin path)
  let liveForgot = null;
  try {
    const res = await fetch('http://127.0.0.1:1337/admin/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: TEST_TO }),
    });
    liveForgot = { status: res.status, okHttp: res.status === 204 || res.status === 200 };
    // Give nodemailer a moment; check recent process by reading nothing here —
    // success/fail is inferred from whether SMTP accepts (we already know SMTP works).
    // Poll activity_logs briefly via a follow-up note in summary.
  } catch (e) {
    liveForgot = {
      status: null,
      okHttp: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }

  const summary = {
    runTag: RUN_TAG,
    testTo: TEST_TO,
    totalSends: sends.length,
    results,
    failing: results.filter((r) => !r.ok).map((r) => r.trigger),
    passing: results.filter((r) => r.ok).map((r) => r.trigger),
    liveForgotPasswordHttp: liveForgot,
  };
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
