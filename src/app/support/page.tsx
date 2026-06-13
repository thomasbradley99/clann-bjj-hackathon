'use client';

export default function SupportPage() {
  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="font-display text-4xl text-[#FFD700] mb-4">
            SUPPORT
          </h1>
          <p className="text-[#FFD700]/70 font-display text-sm">
            Get help with Clann Jiu-Jitsu
          </p>
        </div>

        <div className="space-y-8 text-[#FFD700]/80 font-display leading-relaxed">
          
          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">CONTACT US</h2>
            <div className="bg-[#FFD700]/10 border border-[#FFD700]/30 p-6 rounded">
              <p className="mb-4">
                Need help? We're here to assist you with any questions or issues.
              </p>
              <p className="mb-2">
                <strong>Email Support:</strong> <a href="mailto:thomas@clannai.com" className="underline hover:text-[#FFD700]">thomas@clannai.com</a>
              </p>
              <p className="mb-2">
                <strong>Response Time:</strong> Within 48 hours (usually faster)
              </p>
              <p>
                <strong>Company:</strong> Clann AI Limited
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">FREQUENTLY ASKED QUESTIONS</h2>
            
            <div className="space-y-6">
              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">How does the AI analysis work?</h3>
                <p className="text-[#FFD700]/80">
                  Our AI analyzes your BJJ videos frame-by-frame to identify positions, techniques, 
                  submissions, and transitions. The analysis typically takes 1-3 minutes depending on 
                  video length.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">What video formats are supported?</h3>
                <p className="text-[#FFD700]/80">
                  We support MP4, MOV, and most common video formats. Videos up to 2GB in size and 
                  30 minutes in length work best.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">How do I upload a video?</h3>
                <p className="text-[#FFD700]/80">
                  From your dashboard, click "Upload Video" and select a video from your camera roll 
                  or photo library. The video will be uploaded and analyzed automatically.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">Can I share my analyzed videos?</h3>
                <p className="text-[#FFD700]/80">
                  Yes! Each analyzed video has a unique share link. Anyone with the link can view 
                  your video and analysis without needing an account.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">How accurate is the AI?</h3>
                <p className="text-[#FFD700]/80">
                  Our AI is trained on thousands of BJJ videos and continues to improve. While very 
                  accurate for most positions and techniques, always verify with a qualified instructor.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">Is my video data private?</h3>
                <p className="text-[#FFD700]/80">
                  Yes. Your videos are private by default and stored securely. Only you can see them 
                  unless you explicitly share them. See our <a href="/privacy" className="underline hover:text-[#FFD700]">Privacy Policy</a> for details.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">How do I delete my account?</h3>
                <p className="text-[#FFD700]/80">
                  Go to your account settings and click "Delete Account." All your data and videos 
                  will be permanently deleted within 30 days.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">What subscription plans are available?</h3>
                <p className="text-[#FFD700]/80">
                  We offer Free (limited videos), Individual (unlimited videos), and Gym (team features) 
                  plans. Check the pricing page in the app for current rates.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">Can I cancel my subscription?</h3>
                <p className="text-[#FFD700]/80">
                  Yes, you can cancel anytime through your account settings or the App Store. 
                  You'll retain access until the end of your billing period.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">My video is stuck processing. What do I do?</h3>
                <p className="text-[#FFD700]/80">
                  Most videos process in 1-3 minutes. If it's taking longer than 10 minutes, try 
                  refreshing the page. If the issue persists, contact support with your video ID.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">The app isn't working properly. Help!</h3>
                <p className="text-[#FFD700]/80">
                  First, try closing and reopening the app. If that doesn't work, check for updates 
                  in the App Store. Still having issues? Email us with a description of the problem.
                </p>
              </div>

              <div className="border-l-4 border-[#FFD700]/50 pl-4">
                <h3 className="text-lg text-[#FFD700] mb-2">Do you have an Android version?</h3>
                <p className="text-[#FFD700]/80">
                  Currently, we're iOS-only, but you can use our web app on any device. 
                  An Android app is planned for future release.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">TROUBLESHOOTING</h2>
            
            <div className="space-y-4">
              <div>
                <h3 className="text-lg text-[#FFD700] mb-2">Upload Failed</h3>
                <ul className="list-disc list-inside space-y-1 ml-4 text-[#FFD700]/80">
                  <li>Check your internet connection</li>
                  <li>Ensure video is under 2GB</li>
                  <li>Try a different video format (MP4 works best)</li>
                  <li>Close other apps to free up memory</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg text-[#FFD700] mb-2">Video Won't Play</h3>
                <ul className="list-disc list-inside space-y-1 ml-4 text-[#FFD700]/80">
                  <li>Wait for processing to complete</li>
                  <li>Refresh the page</li>
                  <li>Check your internet connection</li>
                  <li>Try a different browser (Chrome or Safari recommended)</li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg text-[#FFD700] mb-2">Can't Log In</h3>
                <ul className="list-disc list-inside space-y-1 ml-4 text-[#FFD700]/80">
                  <li>Double-check your email and password</li>
                  <li>Use "Forgot Password" to reset</li>
                  <li>Clear your browser cache</li>
                  <li>Try a different browser</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">FEEDBACK & SUGGESTIONS</h2>
            <p className="mb-3">
              We're constantly improving Clann Jiu-Jitsu based on user feedback. If you have ideas 
              for new features, improvements, or just want to share your experience, we'd love to hear from you.
            </p>
            <p>
              Email us at <a href="mailto:thomas@clannai.com" className="underline hover:text-[#FFD700]">thomas@clannai.com</a> with 
              subject line "Feedback" and let us know what you think!
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-[#FFD700] mb-4">ADDITIONAL RESOURCES</h2>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>
                <a href="/privacy" className="underline hover:text-[#FFD700]">Privacy Policy</a> - 
                How we handle your data
              </li>
              <li>
                <a href="/terms" className="underline hover:text-[#FFD700]">Terms & Conditions</a> - 
                Service agreement
              </li>
            </ul>
          </section>

          <section className="border-t border-[#FFD700]/20 pt-6 mt-8">
            <div className="bg-[#FFD700]/10 border border-[#FFD700]/30 p-6 rounded text-center">
              <h3 className="text-xl text-[#FFD700] mb-3">Still Need Help?</h3>
              <p className="mb-4">
                Can't find what you're looking for? Get in touch with our support team.
              </p>
              <a 
                href="mailto:thomas@clannai.com"
                className="inline-block bg-[#FFD700] hover:bg-[#FFD700]/90 text-black px-8 py-3 font-display text-lg transition-colors"
              >
                CONTACT SUPPORT
              </a>
            </div>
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

