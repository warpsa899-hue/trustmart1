import React from 'react';
import { useNavigate } from 'react-router-dom';

const VendorCard = ({ vendor }) => {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/vendor/${vendor._id || vendor.id}`);
  };

  // Use real rating data from vendor model
  const averageRating = vendor.averageRating || 0;
  const ratingCount = vendor.ratingCount || 0;
  const productCount = vendor.productCount || 0;

  // Star rating component
  const StarRating = ({ rating }) => {
    return (
      <div className="flex items-center space-x-1">
        {[...Array(5)].map((_, index) => {
          const filled = index < Math.floor(rating);
          const halfFilled = index === Math.floor(rating) && rating % 1 >= 0.5;
          return (
            <svg
              key={index}
              className={`w-4 h-4 ${
                filled || halfFilled ? 'text-orange-500' : 'text-white/30'
              }`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          );
        })}
      </div>
    );
  };

  return (
    <div 
      className="w-full max-w-80 h-[420px] bg-gray-900 rounded-lg shadow-xl cursor-pointer transition-all duration-300 hover:transform hover:-translate-y-1 hover:shadow-2xl hover:shadow-orange-500/20 hover:bg-gray-800 flex flex-col mx-auto backdrop-blur-sm border border-white/10"
      onClick={handleClick}
    >
      {/* Header Section */}
      <div className="relative h-40 flex-shrink-0">
        <div className="h-30 bg-gradient-to-br from-gray-800 to-gray-700 rounded-t-lg flex items-center justify-center relative">
          {/* Store Icon */}
          <svg className="w-15 h-15 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m2 0h4M9 7h6m-6 4h6m-6 4h6" />
          </svg>
          
          {/* Verified Badge */}
          {vendor.status === 'active' && (
            <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full flex items-center space-x-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Verified</span>
            </div>
          )}
        </div>
        
        {/* Avatar */}
        <div className="absolute bottom-0 left-4 transform translate-y-1/2">
          <div className="w-15 h-15 bg-orange-500 rounded-full flex items-center justify-center text-white text-xl font-bold border-3 border-gray-900">
            {vendor.name?.charAt(0)?.toUpperCase() || 'V'}
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="pt-8 pb-4 px-4 flex-1 flex flex-col">
        <h3 className="text-lg font-bold text-white mb-2 truncate">
          {vendor.name || 'Unnamed Vendor'}
        </h3>
        
        <p className="text-white/80 text-sm mb-4 line-clamp-3 flex-1 overflow-hidden">
          {vendor.description || 'A trusted vendor offering quality products and excellent service.'}
        </p>

        {/* Rating Section */}
        <div className="flex items-center mb-3">
          {ratingCount > 0 ? (
            <>
              <StarRating rating={averageRating} />
              <span className="ml-2 text-white/70 text-sm">
                ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
              </span>
            </>
          ) : (
            <span className="text-white/50 text-sm">No ratings yet</span>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center">
          <span 
            className={`text-xs px-2 py-1 rounded border ${
              productCount > 0 
                ? 'border-orange-500/50 text-orange-500' 
                : 'border-white/30 text-white/70'
            }`}
          >
            {productCount > 0 ? `${productCount} Products` : 'No products yet'}
          </span>
          <span className="text-white/60 text-xs">
            {vendor.status === 'active' ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default VendorCard;
