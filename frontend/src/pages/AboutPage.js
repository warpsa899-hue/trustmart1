import React from 'react';

const AboutPage = () => {
  const features = [
    {
      icon: (
        <svg className="w-12 h-12 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      ),
      title: 'Safe & Secure',
      description: 'Payments are held safely until delivery is confirmed',
    },
    {
      icon: (
        <svg className="w-12 h-12 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      title: 'Escrow System',
      description: 'Fair and timely payments for vendors once products are delivered',
    },
    {
      icon: (
        <svg className="w-12 h-12 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        </svg>
      ),
      title: 'Trust & Transparency',
      description: 'Building trust between buyers and vendors through transparent processes',
    },
    {
      icon: (
        <svg className="w-12 h-12 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      ),
      title: 'Sustainable Growth',
      description: '8% commission system that supports platform operations',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with White Background */}
        <div className="bg-white rounded-lg p-8 mb-16 shadow-lg">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
              🛒 About TrustMart
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              An innovative multi-vendor e-commerce marketplace solving trust and transparency problems in online commerce
            </p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid gap-8 lg:gap-12">
          {/* Story Section */}
          <div className="bg-gray-900 rounded-xl p-8 shadow-xl">
            <h2 className="text-3xl font-bold text-orange-500 mb-6">Our Story</h2>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <p className="text-white/90 mb-4 leading-relaxed">
                  TrustMart is an innovative multi-vendor e-commerce marketplace developed by{' '}
                  <span className="font-semibold text-orange-400">Thapelo Lekhuane</span> and{' '}
                  <span className="font-semibold text-orange-400">Cyc Acres</span> in 2025.
                </p>
                <p className="text-white/80 mb-4">
                  We're solving critical trust and transparency problems in online marketplaces:
                </p>
                <ul className="space-y-2 text-white/80">
                  <li className="flex items-start">
                    <span className="text-orange-500 mr-2">•</span>
                    <span><strong className="text-white">Buyers</strong> worry about payment security before receiving goods</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-orange-500 mr-2">•</span>
                    <span><strong className="text-white">Vendors</strong> struggle with delayed or unfair payments</span>
                  </li>
                </ul>
              </div>
              <div className="bg-white/5 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-orange-500 mb-4">Timeline</h3>
                <div className="space-y-4">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-4"></div>
                    <div>
                      <p className="font-semibold text-green-400">2024</p>
                      <p className="text-sm text-white/70">Conceptualization phase</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-orange-500 rounded-full mr-4"></div>
                    <div>
                      <p className="font-semibold text-orange-400">February 2025</p>
                      <p className="text-sm text-white/70">Active development begins</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-orange-500 rounded-full mr-4"></div>
                    <div>
                      <p className="font-semibold text-orange-400">Present</p>
                      <p className="text-sm text-white/70">Live platform serving users</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="bg-gray-900 rounded-xl p-8 shadow-xl">
            <h2 className="text-3xl font-bold text-orange-500 mb-6 text-center">Our Solution</h2>
            <p className="text-center text-white/80 mb-8 text-lg">
              TrustMart integrates an escrow-based payment system that ensures:
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, index) => (
                <div key={index} className="bg-white/5 rounded-lg p-6 text-center hover:bg-white/10 transition-colors">
                  <div className="flex justify-center mb-4">{feature.icon}</div>
                  <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                  <p className="text-white/70 text-sm leading-relaxed">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Benefits */}
          <div className="bg-gray-900 rounded-xl p-8 shadow-xl">
            <h2 className="text-3xl font-bold text-orange-500 mb-8 text-center">Benefits for Everyone</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-green-400 mb-3">For Buyers</h3>
                <p className="text-white/80 text-sm leading-relaxed">
                  Shop with confidence knowing your payments are protected until delivery confirmation.
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h4M9 7h6m-6 4h6m-6 4h6" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-purple-400 mb-3">For Vendors</h3>
                <p className="text-white/80 text-sm leading-relaxed">
                  Focus on great products and service while we ensure fair, timely payments.
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-orange-400 mb-3">For Platform</h3>
                <p className="text-white/80 text-sm leading-relaxed">
                  Sustainable 8% commission model supports continuous platform improvement.
                </p>
              </div>
            </div>
          </div>

          {/* Technology */}
          <div className="bg-gray-900 rounded-xl p-8 shadow-xl">
            <h2 className="text-3xl font-bold text-orange-500 mb-6 text-center">Built with Modern Technology</h2>
            <p className="text-center text-white/80 mb-8 max-w-4xl mx-auto">
              Combining modern technologies to deliver a secure, scalable, and user-friendly marketplace.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {['Node.js', 'Express', 'MongoDB', 'React', 'Tailwind CSS', 'Stripe', 'JWT', 'REST APIs'].map((tech) => (
                <span 
                  key={tech} 
                  className="px-4 py-2 bg-white/10 text-white rounded-full text-sm font-medium hover:bg-white/20 transition-colors"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
