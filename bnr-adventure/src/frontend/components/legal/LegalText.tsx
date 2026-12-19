// Privacy Policy and Terms of Service text, shown in LegalModal.
// Written for the Data Privacy Act of 2012 (RA 10173). Have a lawyer review it before launch.

export const LEGAL_UPDATED = 'December 19, 2026';
const org = 'Biyahe ni Ray';
const contact = 'support@biyaheniray.ph';

export function PrivacyText() {
  return (
    <>
      <p>
        {org} (&ldquo;we&rdquo;) organizes hiking and outdoor trips in the Philippines. This policy explains what personal
        information we collect, why, how long we keep it, and your rights under the Data Privacy Act of 2012 (Republic Act
        No. 10173).
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email address, mobile number, and password (stored only as a one-way hash).</li>
        <li><strong>Emergency contact:</strong> the name and number of someone we can call if something happens on a trip.</li>
        <li><strong>Booking details:</strong> trips you book, joiner names, dates, and booking status.</li>
        <li><strong>Payment proof:</strong> the receipt image, reference number, amount, and payment method you submit. We do not collect card numbers.</li>
        <li><strong>Health and safety information (sensitive):</strong> medical conditions and allergies you write in the trip waiver.</li>
        <li><strong>Reviews and support messages</strong> you send us.</li>
        <li><strong>Technical data:</strong> a session cookie that keeps you signed in, and your IP address, used only to block abuse.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To create your account and handle your bookings and payments (needed to fulfil our contract with you).</li>
        <li>To keep you safe on the trail: coordinators see your emergency contact and waiver for the trip you joined.</li>
        <li>To send booking updates, verification codes, and password reset emails.</li>
        <li>To keep accounting and tax records, as required by law.</li>
        <li>To protect the site from fraud and abuse.</li>
      </ul>
      <p>
        We process your health information only with your consent, which you give when you sign the trip waiver. We do not
        sell your information or use it for advertising.
      </p>

      <h2>Who we share it with</h2>
      <ul>
        <li>Our trip coordinators, for the trips you join.</li>
        <li>Park offices and local government units, when a permit requires participant names.</li>
        <li>Service providers that run the site for us: database hosting (Neon), web hosting (Vercel), and email delivery (Resend). Some of them store data outside the Philippines; we use providers that protect it with security measures comparable to ours.</li>
        <li>Authorities, when the law requires it.</li>
      </ul>

      <h2>How long we keep it</h2>
      <ul>
        <li>Account details: until you delete your account.</li>
        <li>Waivers and health information: deleted when you delete your account.</li>
        <li>Booking and payment records: kept for up to 10 years for tax and accounting purposes, as required by Philippine law. When you delete your account, these records are kept without your name, email, or contact details.</li>
      </ul>

      <h2>How we protect it</h2>
      <p>
        Data is sent over encrypted connections (HTTPS). Passwords are hashed. Only staff who need the information for your
        trip can see it. Sign-in attempts are rate limited.
      </p>

      <h2>Your rights</h2>
      <p>Under the Data Privacy Act you have the right to:</p>
      <ul>
        <li>Be informed about how your data is used (this page).</li>
        <li>Access your data: download a copy anytime from <strong>Settings &rsaquo; Your data</strong>.</li>
        <li>Correct your data: edit your profile in Settings, or ask us.</li>
        <li>Erase or block your data: delete your account from <strong>Settings &rsaquo; Your data</strong>.</li>
        <li>Data portability: the download is a standard JSON file.</li>
        <li>Object to processing and withdraw consent.</li>
        <li>File a complaint with the National Privacy Commission (privacy.gov.ph).</li>
      </ul>

      <h2>Contact our Data Protection Officer</h2>
      <p>
        For any privacy question or request, email <a href={`mailto:${contact}`}>{contact}</a>. We reply within 15 days.
      </p>

      <h2>Changes</h2>
      <p>If we change this policy, we will update the date above and tell you by email when the change is significant.</p>
    </>
  );
}

export function TermsText() {
  return (
    <>
      <p>
        These terms apply when you use the {org} website and book a trip with us. By creating an account you agree to them
        and to our Privacy Policy.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Give true and current details, especially your name and emergency contact.</li>
        <li>Keep your password private. You are responsible for bookings made from your account.</li>
        <li>You must be at least 18 to create an account. Minors may join trips only with a parent or guardian who books for them.</li>
      </ul>

      <h2>Bookings and payment</h2>
      <ul>
        <li>A booking is held when you submit it and confirmed once we verify your payment.</li>
        <li>Prices, deposit amounts, and the cancellation policy are shown on each trip before you book.</li>
        <li>We may cancel a trip for safety reasons such as weather advisories, trail closures, or too few joiners. In that case we offer a new date or a refund.</li>
      </ul>

      <h2>Safety on the trail</h2>
      <ul>
        <li>Outdoor activities carry real risk. You join at your own risk and must sign the trip waiver.</li>
        <li>Tell us about medical conditions that may affect you on the trip.</li>
        <li>Follow your coordinator&rsquo;s instructions and Leave No Trace principles. A coordinator may stop you from continuing if it is unsafe.</li>
      </ul>

      <h2>Reviews and content</h2>
      <p>Reviews must be honest and respectful. We may remove content that is false, abusive, or unlawful.</p>

      <h2>Ending your account</h2>
      <p>
        You can delete your account anytime from Settings. We may suspend accounts that abuse the site or other joiners.
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms: <a href={`mailto:${contact}`}>{contact}</a>.</p>
    </>
  );
}
