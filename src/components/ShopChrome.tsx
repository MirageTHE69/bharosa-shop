'use client';

import React from 'react';
import { Navbar } from '@/components/Navbar';
import { PromoBar } from '@/components/PromoBar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { VerificationModal } from '@/components/VerificationModal';
import { SellerRegistrationModal } from '@/components/SellerRegistrationModal';
import { useAppShell } from '@/context/AppShellContext';
import type { Category, ProfileRole, ProductWithVendor } from '@/types/database';

interface ShopChromeProps {
  children: React.ReactNode;
  user: { fullName: string | null; email: string | null; role: ProfileRole } | null;
  verifyProducts: ProductWithVendor[];
  footerCategories: Category[];
}

export function ShopChrome({ children, user, verifyProducts, footerCategories }: ShopChromeProps) {
  const {
    cartItems,
    cartCount,
    updateQuantity,
    removeItem,
    isCartOpen,
    openCart,
    closeCart,
    isVerifyModalOpen,
    openVerifyModal,
    closeVerifyModal,
    isSellerModalOpen,
    openSellerModal,
    closeSellerModal,
  } = useAppShell();

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F4] text-[#24291F]">
      <PromoBar />
      <Navbar
        cartCount={cartCount}
        onOpenCart={openCart}
        onOpenVerifyModal={openVerifyModal}
        onOpenSellerModal={openSellerModal}
        user={user}
      />

      <main className="flex-grow">{children}</main>

      <Footer onOpenVerifyModal={openVerifyModal} onOpenSellerModal={openSellerModal} categories={footerCategories} />

      <VerificationModal
        isOpen={isVerifyModalOpen}
        onClose={closeVerifyModal}
        products={verifyProducts}
      />

      <SellerRegistrationModal
        isOpen={isSellerModalOpen}
        onClose={closeSellerModal}
        isSignedIn={!!user}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={closeCart}
        items={cartItems}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onOpenVerifyModal={openVerifyModal}
      />
    </div>
  );
}
