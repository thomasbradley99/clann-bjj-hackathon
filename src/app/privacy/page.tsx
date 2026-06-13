'use client';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="font-display text-4xl text-[#FFD700] mb-4">
            PRIVACY POLICY
          </h1>
          <p className="text-[#FFD700]/70 font-display text-sm">
            Last updated: November 6, 2025
          </p>
        </div>

        <div className="space-y-8 text-[#FFD700]/80 font-display leading-relaxed">
          
          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">1. INTRODUCTION</h2>
            <p className="mb-3">
              Clann AI Limited ("we," "our," or "us") operates the Clann Jiu-Jitsu mobile application 
              and web service (collectively, the "Service"). This Privacy Policy explains how we collect, 
              use, disclose, and safeguard your information when you use our Service.
            </p>
            <p>
              By using our Service, you agree to the collection and use of information in accordance 
              with this policy. If you do not agree with our policies and practices, do not use our Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">2. INFORMATION WE COLLECT</h2>
            
            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">2.1 Personal Information</h3>
            <p className="mb-3">When you create an account, we collect:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Name</li>
              <li>Email address</li>
              <li>Password (encrypted)</li>
              <li>Account creation date</li>
            </ul>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">2.2 Video Content</h3>
            <p className="mb-3">When you upload videos for analysis, we collect and process:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Video files (Brazilian Jiu-Jitsu training footage)</li>
              <li>Video metadata (duration, file size, upload date)</li>
              <li>AI-generated analysis results</li>
              <li>Timestamps and event markers</li>
            </ul>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">2.3 Usage Data</h3>
            <p className="mb-3">We automatically collect:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Device information (type, operating system)</li>
              <li>App usage statistics (features accessed, time spent)</li>
              <li>Log data (IP address, browser type, access times)</li>
              <li>Analytics data to improve service performance</li>
            </ul>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">2.4 Mobile Permissions</h3>
            <p className="mb-3">Our mobile app may request access to:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li><strong>Photo Library:</strong> To select and upload training videos for analysis</li>
              <li><strong>Camera:</strong> To record training videos directly (optional)</li>
              <li><strong>Storage:</strong> To save analyzed videos and results</li>
            </ul>
            <p className="mt-2">You can revoke these permissions at any time through your device settings.</p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">3. HOW WE USE YOUR INFORMATION</h2>
            <p className="mb-3">We use the collected information to:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Provide AI-powered video analysis and coaching feedback</li>
              <li>Process and store your training videos securely</li>
              <li>Maintain and improve our Service functionality</li>
              <li>Send you service-related notifications and updates</li>
              <li>Respond to your support requests and inquiries</li>
              <li>Monitor usage patterns to improve AI accuracy</li>
              <li>Ensure platform security and prevent fraud</li>
              <li>Comply with legal obligations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">4. THIRD-PARTY SERVICES</h2>
            <p className="mb-3">
              We use the following third-party service providers to operate our Service:
            </p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">4.1 Amazon Web Services (AWS)</h3>
            <p className="mb-2">
              <strong>Purpose:</strong> Video storage, database hosting, and cloud processing
            </p>
            <p className="mb-2">
              <strong>Data shared:</strong> Videos, user data, analysis results
            </p>
            <p>
              <strong>Privacy Policy:</strong> <a href="https://aws.amazon.com/privacy/" target="_blank" rel="noopener" className="underline hover:text-[#FFD700]">aws.amazon.com/privacy</a>
            </p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">4.2 Google Gemini API</h3>
            <p className="mb-2">
              <strong>Purpose:</strong> AI-powered video analysis and technique recognition
            </p>
            <p className="mb-2">
              <strong>Data shared:</strong> Video frames, duration metadata (no personal identifiers)
            </p>
            <p>
              <strong>Privacy Policy:</strong> <a href="https://policies.google.com/privacy" target="_blank" rel="noopener" className="underline hover:text-[#FFD700]">policies.google.com/privacy</a>
            </p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">4.3 Analytics Services</h3>
            <p className="mb-2">
              <strong>Purpose:</strong> Monitor app performance and user engagement
            </p>
            <p className="mb-2">
              <strong>Data shared:</strong> Anonymized usage statistics, device information
            </p>
            <p className="mb-3">
              We may use services like PostHog or similar analytics platforms to understand how users interact with our Service.
            </p>
            <p>
              You can opt out of analytics tracking through your account settings.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">5. DATA SHARING AND DISCLOSURE</h2>
            
            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">5.1 We DO NOT Sell Your Data</h3>
            <p className="mb-3">
              We will never sell, rent, or trade your personal information or videos to third parties for marketing purposes.
            </p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">5.2 Sharing Features</h3>
            <p className="mb-3">
              You may choose to share analyzed videos using our share link feature. When you share a video:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Anyone with the unique share link can view the video and analysis</li>
              <li>Shared videos are publicly accessible but not indexed by search engines</li>
              <li>You can revoke share access at any time</li>
            </ul>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">5.3 Legal Requirements</h3>
            <p>
              We may disclose your information if required by law, court order, or government request, 
              or if we believe disclosure is necessary to protect our rights, your safety, or the safety of others.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">6. DATA RETENTION</h2>
            <p className="mb-3">
              We retain your information for as long as necessary to provide our Service:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Account Data:</strong> Retained until you delete your account</li>
              <li><strong>Videos:</strong> Stored indefinitely unless you request deletion</li>
              <li><strong>Analysis Results:</strong> Retained with associated videos</li>
              <li><strong>Log Data:</strong> Retained for 90 days for security and debugging</li>
            </ul>
            <p className="mt-3">
              After account deletion, we permanently remove all personal data and videos within 30 days, 
              except where retention is required by law.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">7. DATA SECURITY</h2>
            <p className="mb-3">
              We implement industry-standard security measures to protect your information:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Encryption:</strong> All data transmitted using TLS/SSL encryption</li>
              <li><strong>Password Security:</strong> Passwords are hashed using bcrypt</li>
              <li><strong>Secure Storage:</strong> Videos stored in AWS S3 with access controls</li>
              <li><strong>Authentication:</strong> JWT tokens with expiration for secure sessions</li>
              <li><strong>Access Controls:</strong> Limited employee access to user data</li>
            </ul>
            <p className="mt-3">
              However, no method of transmission over the internet is 100% secure. While we strive to 
              protect your information, we cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">8. YOUR PRIVACY RIGHTS</h2>
            <p className="mb-3">Depending on your location, you have the following rights:</p>
            
            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">8.1 Access and Portability</h3>
            <p>Request a copy of all personal data we hold about you in a machine-readable format.</p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">8.2 Correction</h3>
            <p>Update or correct inaccurate personal information through your account settings.</p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">8.3 Deletion</h3>
            <p>Request deletion of your account and all associated data at any time.</p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">8.4 Objection and Restriction</h3>
            <p>Object to certain data processing activities or request restriction of processing.</p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">8.5 Withdraw Consent</h3>
            <p className="mb-3">Withdraw consent for data processing where consent is the legal basis.</p>

            <p className="mt-4">
              To exercise any of these rights, contact us at <a href="mailto:privacy@clannai.com" className="underline hover:text-[#FFD700]">privacy@clannai.com</a> 
              or use the account deletion feature in your app settings.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">9. CHILDREN'S PRIVACY</h2>
            <p className="mb-3">
              Our Service is not intended for children under 13 years of age. We do not knowingly collect 
              personal information from children under 13.
            </p>
            <p>
              If you are a parent or guardian and believe your child has provided us with personal information, 
              please contact us immediately. We will delete such information from our systems within 48 hours.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">10. INTERNATIONAL USERS</h2>
            
            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">10.1 GDPR Compliance (EU/UK Users)</h3>
            <p className="mb-3">
              If you are located in the European Economic Area or United Kingdom, we process your data 
              under the following legal bases:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li><strong>Consent:</strong> You have given explicit consent for video analysis</li>
              <li><strong>Contract:</strong> Processing is necessary to provide our Service</li>
              <li><strong>Legitimate Interest:</strong> To improve our AI models and Service quality</li>
            </ul>
            <p className="mt-3">
              You have the right to lodge a complaint with your local data protection authority.
            </p>

            <h3 className="text-lg text-[#FFD700] mb-2 mt-4">10.2 CCPA Compliance (California Users)</h3>
            <p className="mb-3">
              California residents have additional rights under the California Consumer Privacy Act:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Right to know what personal information is collected</li>
              <li>Right to know if personal information is sold or disclosed</li>
              <li>Right to say no to the sale of personal information (we don't sell data)</li>
              <li>Right to deletion</li>
              <li>Right to non-discrimination for exercising CCPA rights</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">11. COOKIES AND TRACKING</h2>
            <p className="mb-3">
              We use cookies and similar tracking technologies to:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Keep you logged in to your account</li>
              <li>Remember your preferences</li>
              <li>Analyze service usage and performance</li>
              <li>Improve user experience</li>
            </ul>
            <p className="mt-3">
              You can control cookies through your browser settings. Note that disabling cookies may 
              limit some functionality of our Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">12. CHANGES TO THIS POLICY</h2>
            <p className="mb-3">
              We may update this Privacy Policy from time to time to reflect changes in our practices 
              or legal requirements. We will notify you of any material changes by:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Posting the updated policy with a new "Last updated" date</li>
              <li>Sending you an email notification (for significant changes)</li>
              <li>Displaying an in-app notification</li>
            </ul>
            <p className="mt-3">
              Your continued use of the Service after changes are posted constitutes acceptance of the updated policy.
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">13. CONTACT US</h2>
            <p className="mb-3">
              If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, 
              please contact us:
            </p>
            <div className="bg-[#FFD700]/10 border border-[#FFD700]/30 p-4 rounded">
              <p className="mb-1"><strong>Email:</strong> <a href="mailto:privacy@clannai.com" className="underline hover:text-[#FFD700]">privacy@clannai.com</a></p>
              <p className="mb-1"><strong>Support:</strong> <a href="mailto:thomas@clannai.com" className="underline hover:text-[#FFD700]">thomas@clannai.com</a></p>
              <p className="mb-1"><strong>Company:</strong> Clann AI Limited</p>
              <p><strong>Response Time:</strong> We aim to respond within 48 hours</p>
            </div>
          </section>

          <section className="border-t border-[#FFD700]/20 pt-6">
            <p className="text-sm text-[#FFD700]/60">
              This Privacy Policy is effective as of November 6, 2025 and applies to all users of the 
              Clann Jiu-Jitsu Service worldwide.
            </p>
          </section>
        </div>

        <div className="mt-12 text-center">
          <button 
            onClick={() => window.close()}
            className="bg-black border-2 border-[#FFD700] text-[#FFD700] hover:bg-[#FFD700] hover:text-black px-6 py-3 font-display transition-colors"
          >
            CLOSE WINDOW
          </button>
        </div>
      </div>
    </div>
  );
}
