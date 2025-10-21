import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { fetchVendors } from '../store/vendorSlice';
import VendorCard from '../components/VendorCard';

const VendorsListPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { list: vendors, isLoading, error } = useSelector(state => state.vendors);
  const { isAuthenticated } = useSelector(state => state.auth);
  
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    dispatch(fetchVendors());
  }, [dispatch]);

  const filteredVendors = vendors.filter(vendor => 
    vendor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vendor.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vendor.contactEmail?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleBecomeVendor = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate('/vendor-registration');
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6">
            <div className="flex items-center mb-4 sm:mb-0">
              <svg className="w-10 h-10 text-white mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h4M9 7h6m-6 4h6m-6 4h6" />
              </svg>
              <h1 className="text-3xl md:text-4xl font-bold text-white">All Vendors</h1>
            </div>
            
            <button
              onClick={handleBecomeVendor}
              className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Become a Vendor
            </button>
          </div>

          <p className="text-white/80 text-lg mb-6">
            Discover trusted vendors and their quality products
          </p>

          {/* Search Bar */}
          <div className="relative max-w-2xl">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="w-5 h-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search vendors by name, description, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 py-3 bg-transparent border border-white/30 rounded-lg text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-colors"
            />
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-orange-500"></div>
          </div>
        ) : filteredVendors.length === 0 ? (
          <div className="text-center py-16">
            <svg className="w-24 h-24 text-white/30 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h4M9 7h6m-6 4h6m-6 4h6" />
            </svg>
            <h2 className="text-2xl font-bold text-white/70 mb-4">
              {searchTerm ? 'No vendors found' : 'No vendors available yet'}
            </h2>
            <p className="text-white/50 mb-8 max-w-md mx-auto">
              {searchTerm 
                ? 'Try adjusting your search terms or browse all vendors.'
                : 'Be the first to join our marketplace! Click the "Become a Vendor" button to get started.'
              }
            </p>
            {!searchTerm && (
              <button
                onClick={handleBecomeVendor}
                className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors inline-flex items-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Become a Vendor
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-white/70">
                {searchTerm ? 
                  `Found ${filteredVendors.length} vendor${filteredVendors.length !== 1 ? 's' : ''} matching "${searchTerm}"` :
                  `${filteredVendors.length} vendor${filteredVendors.length !== 1 ? 's' : ''} available`
                }
              </p>
            </div>
            
            {/* Fixed Grid Layout for Consistent Sizing with Blur Effect - Zoomed Out */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 justify-items-center backdrop-blur-md bg-white/5 p-6 rounded-lg border border-white/10 transform scale-90 origin-top-left">
              {filteredVendors.map((vendor) => (
                <div key={vendor._id || vendor.id} className="w-full flex justify-center">
                  <VendorCard vendor={vendor} />
                </div>
              ))}
            </div>
          </>
        )}

        {/* Floating Action Button for Mobile */}
        <button
          onClick={handleBecomeVendor}
          className="fixed bottom-4 right-4 bg-orange-500 hover:bg-orange-600 text-white w-14 h-14 rounded-full shadow-lg transition-colors flex items-center justify-center md:hidden z-50"
          aria-label="Become a vendor"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default VendorsListPage;
