import React, { useState, useEffect } from 'react';
import { Plus, Search, Calendar, ShoppingCart, Heart, Clock, Users, X, ChefHat, Trash2, Edit2, Check, ExternalLink } from 'lucide-react';
import { db } from './firebase';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore';

const App = () => {
  const [recipes, setRecipes] = useState([]);
  const [mealPlan, setMealPlan] = useState({});
  const [shoppingList, setShoppingList] = useState([]);
  const [activeView, setActiveView] = useState('recipes');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [showAddRecipe, setShowAddRecipe] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [loading, setLoading] = useState(true);

  const categories = ['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Appetizer'];
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  // Load recipes from Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'recipes'), (snapshot) => {
      const recipesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRecipes(recipesData);
      setLoading(false);
    }, (error) => {
      console.error('Error loading recipes:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Load meal plan from Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'mealPlan'), (snapshot) => {
      const mealPlanData = {};
      snapshot.docs.forEach(doc => {
        mealPlanData[doc.id] = doc.data().recipeIds || [];
      });
      setMealPlan(mealPlanData);
    }, (error) => {
      console.error('Error loading meal plan:', error);
    });

    return () => unsubscribe();
  }, []);

  // Load shopping list from Firestore
  useEffect(() => {
    const loadShoppingList = async () => {
      try {
        const shoppingDoc = await getDocs(collection(db, 'shoppingList'));
        if (!shoppingDoc.empty) {
          const data = shoppingDoc.docs[0].data();
          setShoppingList(data.items || []);
        }
      } catch (error) {
        console.error('Error loading shopping list:', error);
      }
    };
    loadShoppingList();
  }, []);

  const addRecipe = async (recipe) => {
    try {
      const newRecipe = {
        ...recipe,
        createdAt: new Date().toISOString(),
        favorite: false
      };
      await addDoc(collection(db, 'recipes'), newRecipe);
      setShowAddRecipe(false);
    } catch (error) {
      console.error('Error adding recipe:', error);
      alert('Error adding recipe. Please try again.');
    }
  };

  const updateRecipe = async (updatedRecipe) => {
    try {
      const { id, ...recipeData } = updatedRecipe;
      await updateDoc(doc(db, 'recipes', id), recipeData);
      setEditingRecipe(null);
      setSelectedRecipe(null);
    } catch (error) {
      console.error('Error updating recipe:', error);
      alert('Error updating recipe. Please try again.');
    }
  };

  const deleteRecipe = async (id) => {
    try {
      await deleteDoc(doc(db, 'recipes', id));
      setSelectedRecipe(null);
      
      // Remove from meal plan
      const newMealPlan = { ...mealPlan };
      Object.keys(newMealPlan).forEach(async (day) => {
        const filteredIds = newMealPlan[day].filter(recipeId => recipeId !== id);
        if (filteredIds.length !== newMealPlan[day].length) {
          await updateDoc(doc(db, 'mealPlan', day), { recipeIds: filteredIds });
        }
      });
    } catch (error) {
      console.error('Error deleting recipe:', error);
      alert('Error deleting recipe. Please try again.');
    }
  };

  const toggleFavorite = async (id) => {
    try {
      const recipe = recipes.find(r => r.id === id);
      await updateDoc(doc(db, 'recipes', id), { favorite: !recipe.favorite });
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const addToMealPlan = async (day, recipeId) => {
    try {
      const newRecipeIds = [...(mealPlan[day] || []), recipeId];
      await updateDoc(doc(db, 'mealPlan', day), { recipeIds: newRecipeIds }).catch(async () => {
        // Document doesn't exist, create it
        await addDoc(collection(db, 'mealPlan'), { recipeIds: newRecipeIds });
      });
    } catch (error) {
      console.error('Error adding to meal plan:', error);
    }
  };

  const removeFromMealPlan = async (day, recipeId) => {
    try {
      const newRecipeIds = mealPlan[day].filter(id => id !== recipeId);
      await updateDoc(doc(db, 'mealPlan', day), { recipeIds: newRecipeIds });
    } catch (error) {
      console.error('Error removing from meal plan:', error);
    }
  };

  const generateShoppingList = async () => {
    const ingredients = new Map();
    
    Object.values(mealPlan).flat().forEach(recipeId => {
      const recipe = recipes.find(r => r.id === recipeId);
      if (recipe) {
        recipe.ingredients.forEach(ing => {
          const key = ing.item.toLowerCase();
          if (ingredients.has(key)) {
            const existing = ingredients.get(key);
            ingredients.set(key, {
              ...existing,
              amount: `${existing.amount} + ${ing.amount}`,
              recipes: [...existing.recipes, recipe.title]
            });
          } else {
            ingredients.set(key, {
              ...ing,
              recipes: [recipe.title],
              checked: false
            });
          }
        });
      }
    });

    const newShoppingList = Array.from(ingredients.values());
    setShoppingList(newShoppingList);
    
    // Save to Firestore
    try {
      const shoppingDocs = await getDocs(collection(db, 'shoppingList'));
      if (shoppingDocs.empty) {
        await addDoc(collection(db, 'shoppingList'), { items: newShoppingList });
      } else {
        await updateDoc(doc(db, 'shoppingList', shoppingDocs.docs[0].id), { items: newShoppingList });
      }
    } catch (error) {
      console.error('Error saving shopping list:', error);
    }
    
    setActiveView('shopping');
  };

  const toggleShoppingItem = async (index) => {
    const newShoppingList = shoppingList.map((item, i) => 
      i === index ? { ...item, checked: !item.checked } : item
    );
    setShoppingList(newShoppingList);
    
    // Save to Firestore
    try {
      const shoppingDocs = await getDocs(collection(db, 'shoppingList'));
      if (!shoppingDocs.empty) {
        await updateDoc(doc(db, 'shoppingList', shoppingDocs.docs[0].id), { items: newShoppingList });
      }
    } catch (error) {
      console.error('Error updating shopping list:', error);
    }
  };

  const clearShoppingList = async () => {
    setShoppingList([]);
    
    // Clear from Firestore
    try {
      const shoppingDocs = await getDocs(collection(db, 'shoppingList'));
      if (!shoppingDocs.empty) {
        await deleteDoc(doc(db, 'shoppingList', shoppingDocs.docs[0].id));
      }
    } catch (error) {
      console.error('Error clearing shopping list:', error);
    }
  };

  const filteredRecipes = recipes.filter(recipe => {
    const matchesSearch = recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         recipe.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || recipe.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <ChefHat className="w-16 h-16 text-teal-600 mx-auto mb-4 animate-pulse" />
          <p className="text-xl text-gray-700 font-serif">Loading your recipes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-cyan-50 to-emerald-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-teal-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <ChefHat className="w-8 h-8 text-teal-600" />
              <h1 className="text-3xl font-serif text-gray-900">Recipe Collection</h1>
            </div>
            <button
              onClick={() => setShowAddRecipe(true)}
              className="bg-gradient-to-r from-teal-500 to-cyan-500 text-white px-6 py-2.5 rounded-full flex items-center gap-2 hover:shadow-lg transition-all duration-300 hover:scale-105"
            >
              <Plus className="w-5 h-5" />
              Add Recipe
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex gap-2 overflow-x-auto pb-2">
            {[
              { id: 'recipes', icon: ChefHat, label: 'Recipes' },
              { id: 'planner', icon: Calendar, label: 'Meal Planner' },
              { id: 'shopping', icon: ShoppingCart, label: `Shopping List${shoppingList.length > 0 ? ` (${shoppingList.length})` : ''}` }
            ].map(view => (
              <button
                key={view.id}
                onClick={() => setActiveView(view.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 whitespace-nowrap ${
                  activeView === view.id
                    ? 'bg-gradient-to-r from-teal-500 to-cyan-500 text-white shadow-md'
                    : 'bg-white/50 text-gray-700 hover:bg-white'
                }`}
              >
                <view.icon className="w-4 h-4" />
                {view.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Recipes View */}
        {activeView === 'recipes' && (
          <div>
            {/* Search and Filter */}
            <div className="mb-6 flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search recipes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-full border-2 border-teal-200 focus:border-teal-400 focus:outline-none bg-white/80 backdrop-blur-sm"
                />
              </div>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-6 py-3 rounded-full border-2 border-teal-200 focus:border-teal-400 focus:outline-none bg-white/80 backdrop-blur-sm"
              >
                <option value="all">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {/* Recipe Grid */}
            {filteredRecipes.length === 0 ? (
              <div className="text-center py-16">
                <ChefHat className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                <p className="text-xl text-gray-500 font-serif mb-2">No recipes yet</p>
                <p className="text-gray-400">Start by adding your first recipe!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRecipes.map((recipe, index) => (
                  <div
                    key={recipe.id}
                    onClick={() => setSelectedRecipe(recipe)}
                    className="bg-white/80 backdrop-blur-sm rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-teal-300 group"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="h-48 bg-gradient-to-br from-teal-400 to-cyan-400 relative overflow-hidden">
                      <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors" />
                      <div className="absolute top-3 right-3 flex gap-2">
                        {recipe.url && (
                          <a
                            href={recipe.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-2 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white transition-colors"
                            title="View original recipe"
                          >
                            <ExternalLink className="w-5 h-5 text-blue-600" />
                          </a>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavorite(recipe.id);
                          }}
                          className="p-2 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white transition-colors"
                        >
                          <Heart
                            className={`w-5 h-5 ${recipe.favorite ? 'fill-rose-500 text-rose-500' : 'text-gray-600'}`}
                          />
                        </button>
                      </div>
                      {recipe.category && (
                        <div className="absolute bottom-3 left-3">
                          <span className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-sm font-medium text-gray-700">
                            {recipe.category}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <h3 className="text-xl font-serif text-gray-900 mb-2 line-clamp-2">{recipe.title}</h3>
                      {recipe.description && (
                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{recipe.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        {recipe.prepTime && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{recipe.prepTime}</span>
                          </div>
                        )}
                        {recipe.servings && (
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            <span>{recipe.servings}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Meal Planner View */}
        {activeView === 'planner' && (
          <div>
            <div className="mb-6 flex justify-between items-center">
              <h2 className="text-2xl font-serif text-gray-900">Weekly Meal Plan</h2>
              {Object.values(mealPlan).flat().length > 0 && (
                <button
                  onClick={generateShoppingList}
                  className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-2.5 rounded-full flex items-center gap-2 hover:shadow-lg transition-all duration-300"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Generate Shopping List
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {daysOfWeek.map(day => (
                <div key={day} className="bg-white/80 backdrop-blur-sm rounded-2xl p-5 shadow-md border-2 border-teal-100">
                  <h3 className="text-lg font-serif text-gray-900 mb-3 pb-2 border-b-2 border-teal-200">{day}</h3>
                  <div className="space-y-2 mb-3">
                    {(mealPlan[day] || []).map(recipeId => {
                      const recipe = recipes.find(r => r.id === recipeId);
                      return recipe ? (
                        <div
                          key={recipeId}
                          className="bg-gradient-to-r from-teal-50 to-cyan-50 p-3 rounded-xl flex justify-between items-start gap-2 group hover:shadow-md transition-shadow"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 text-sm truncate">{recipe.title}</p>
                            {recipe.category && (
                              <p className="text-xs text-gray-500 mt-1">{recipe.category}</p>
                            )}
                          </div>
                          <button
                            onClick={() => removeFromMealPlan(day, recipeId)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white rounded-lg"
                          >
                            <X className="w-4 h-4 text-gray-500" />
                          </button>
                        </div>
                      ) : null;
                    })}
                  </div>
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        addToMealPlan(day, e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border-2 border-teal-200 focus:border-teal-400 focus:outline-none text-sm bg-white"
                  >
                    <option value="">+ Add meal</option>
                    {recipes.map(recipe => (
                      <option key={recipe.id} value={recipe.id}>{recipe.title}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shopping List View */}
        {activeView === 'shopping' && (
          <div>
            <div className="mb-6 flex justify-between items-center">
              <h2 className="text-2xl font-serif text-gray-900">Shopping List</h2>
              {shoppingList.length > 0 && (
                <button
                  onClick={clearShoppingList}
                  className="text-gray-600 hover:text-red-600 px-4 py-2 rounded-full hover:bg-white transition-all"
                >
                  Clear All
                </button>
              )}
            </div>

            {shoppingList.length === 0 ? (
              <div className="text-center py-16 bg-white/80 rounded-2xl backdrop-blur-sm">
                <ShoppingCart className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                <p className="text-xl text-gray-500 font-serif mb-2">No shopping list yet</p>
                <p className="text-gray-400">Add meals to your planner and generate a shopping list</p>
              </div>
            ) : (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-md">
                <div className="space-y-3">
                  {shoppingList.map((item, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-4 p-4 rounded-xl border-2 transition-all ${
                        item.checked
                          ? 'bg-gray-50 border-gray-200'
                          : 'bg-white border-teal-200 hover:border-teal-300'
                      }`}
                    >
                      <button
                        onClick={() => toggleShoppingItem(index)}
                        className={`mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                          item.checked
                            ? 'bg-green-500 border-green-500'
                            : 'border-teal-300 hover:border-teal-400'
                        }`}
                      >
                        {item.checked && <Check className="w-4 h-4 text-white" />}
                      </button>
                      <div className="flex-1">
                        <p className={`font-medium ${item.checked ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                          {item.amount} {item.unit} {item.item}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          For: {item.recipes.join(', ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add/Edit Recipe Modal */}
      {(showAddRecipe || editingRecipe) && (
        <RecipeForm
          recipe={editingRecipe}
          onSave={editingRecipe ? updateRecipe : addRecipe}
          onClose={() => {
            setShowAddRecipe(false);
            setEditingRecipe(null);
          }}
        />
      )}

      {/* Recipe Detail Modal */}
      {selectedRecipe && !editingRecipe && (
        <RecipeDetail
          recipe={selectedRecipe}
          onClose={() => setSelectedRecipe(null)}
          onEdit={() => setEditingRecipe(selectedRecipe)}
          onDelete={() => deleteRecipe(selectedRecipe.id)}
          onToggleFavorite={() => toggleFavorite(selectedRecipe.id)}
        />
      )}
    </div>
  );
};

// Recipe Form Component
const RecipeForm = ({ recipe, onSave, onClose }) => {
  const [formData, setFormData] = useState(recipe || {
    title: '',
    description: '',
    category: '',
    prepTime: '',
    servings: '',
    ingredients: [{ amount: '', unit: '', item: '' }],
    steps: [''],
    notes: '',
    url: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const addIngredient = () => {
    setFormData({
      ...formData,
      ingredients: [...formData.ingredients, { amount: '', unit: '', item: '' }]
    });
  };

  const updateIngredient = (index, field, value) => {
    const newIngredients = [...formData.ingredients];
    newIngredients[index][field] = value;
    setFormData({ ...formData, ingredients: newIngredients });
  };

  const removeIngredient = (index) => {
    setFormData({
      ...formData,
      ingredients: formData.ingredients.filter((_, i) => i !== index)
    });
  };

  const addStep = () => {
    setFormData({
      ...formData,
      steps: [...formData.steps, '']
    });
  };

  const updateStep = (index, value) => {
    const newSteps = [...formData.steps];
    newSteps[index] = value;
    setFormData({ ...formData, steps: newSteps });
  };

  const removeStep = (index) => {
    setFormData({
      ...formData,
      steps: formData.steps.filter((_, i) => i !== index)
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full my-8 shadow-2xl">
        <div className="p-6 border-b-2 border-teal-100 flex justify-between items-center sticky top-0 bg-white rounded-t-2xl z-10">
          <h2 className="text-2xl font-serif text-gray-900">
            {recipe ? 'Edit Recipe' : 'Add New Recipe'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Recipe Title *</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                placeholder="e.g., Classic Spaghetti Carbonara"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                rows="2"
                placeholder="Brief description of the dish..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Recipe URL</label>
              <input
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                placeholder="https://example.com/recipe (optional)"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                >
                  <option value="">Select...</option>
                  {['Breakfast', 'Lunch', 'Dinner', 'Dessert', 'Snack', 'Appetizer'].map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Prep Time</label>
                <input
                  type="text"
                  value={formData.prepTime}
                  onChange={(e) => setFormData({ ...formData, prepTime: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                  placeholder="e.g., 30 mins"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Servings</label>
                <input
                  type="text"
                  value={formData.servings}
                  onChange={(e) => setFormData({ ...formData, servings: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                  placeholder="e.g., 4 people"
                />
              </div>
            </div>
          </div>

          {/* Ingredients */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Ingredients *</label>
            <div className="space-y-3">
              {formData.ingredients.map((ing, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={ing.amount}
                    onChange={(e) => updateIngredient(index, 'amount', e.target.value)}
                    className="w-24 px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                    placeholder="Amount"
                  />
                  <input
                    type="text"
                    value={ing.unit}
                    onChange={(e) => updateIngredient(index, 'unit', e.target.value)}
                    className="w-24 px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                    placeholder="Unit"
                  />
                  <input
                    type="text"
                    required
                    value={ing.item}
                    onChange={(e) => updateIngredient(index, 'item', e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                    placeholder="Ingredient"
                  />
                  {formData.ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeIngredient(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addIngredient}
              className="mt-3 text-teal-600 hover:text-teal-700 flex items-center gap-1 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Add Ingredient
            </button>
          </div>

          {/* Steps */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Instructions *</label>
            <div className="space-y-3">
              {formData.steps.map((step, index) => (
                <div key={index} className="flex gap-2">
                  <div className="w-8 h-10 flex items-center justify-center bg-teal-100 rounded-lg text-teal-700 font-medium text-sm flex-shrink-0">
                    {index + 1}
                  </div>
                  <textarea
                    required
                    value={step}
                    onChange={(e) => updateStep(index, e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
                    rows="2"
                    placeholder="Describe this step..."
                  />
                  {formData.steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStep(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addStep}
              className="mt-3 text-teal-600 hover:text-teal-700 flex items-center gap-1 text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Add Step
            </button>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-teal-400 focus:outline-none"
              rows="3"
              placeholder="Tips, variations, or storage instructions..."
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white py-3 rounded-xl font-medium hover:shadow-lg transition-all duration-300"
            >
              {recipe ? 'Update Recipe' : 'Add Recipe'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Recipe Detail Component
const RecipeDetail = ({ recipe, onClose, onEdit, onDelete, onToggleFavorite }) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full my-8 shadow-2xl">
        {/* Header */}
        <div className="h-64 bg-gradient-to-br from-teal-400 to-cyan-400 rounded-t-2xl relative">
          <div className="absolute top-4 right-4 flex gap-2">
            <button
              onClick={onToggleFavorite}
              className="p-3 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white transition-colors"
            >
              <Heart
                className={`w-6 h-6 ${recipe.favorite ? 'fill-rose-500 text-rose-500' : 'text-gray-600'}`}
              />
            </button>
            <button
              onClick={onClose}
              className="p-3 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white transition-colors"
            >
              <X className="w-6 h-6 text-gray-600" />
            </button>
          </div>
          {recipe.url && (
            <div className="absolute bottom-4 right-6">
              <a
                href={recipe.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-white/90 backdrop-blur-sm rounded-full text-sm font-medium text-blue-600 hover:bg-white transition-colors flex items-center gap-2 shadow-md hover:shadow-lg"
              >
                <ExternalLink className="w-4 h-4" />
                View Original Recipe
              </a>
            </div>
          )}
          {recipe.category && (
            <div className="absolute bottom-4 left-6">
              <span className="px-4 py-2 bg-white/90 backdrop-blur-sm rounded-full text-sm font-medium text-gray-700">
                {recipe.category}
              </span>
            </div>
          )}
        </div>

        <div className="p-6 md:p-8">
          {/* Title and Meta */}
          <h2 className="text-3xl font-serif text-gray-900 mb-3">{recipe.title}</h2>
          {recipe.description && (
            <p className="text-gray-600 mb-4">{recipe.description}</p>
          )}
          <div className="flex items-center gap-6 text-gray-600 mb-6 pb-6 border-b-2 border-gray-100">
            {recipe.prepTime && (
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-500" />
                <span>{recipe.prepTime}</span>
              </div>
            )}
            {recipe.servings && (
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-teal-500" />
                <span>{recipe.servings}</span>
              </div>
            )}
          </div>

          {/* Ingredients */}
          <div className="mb-6">
            <h3 className="text-xl font-serif text-gray-900 mb-3">Ingredients</h3>
            <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-xl p-4">
              <ul className="space-y-2">
                {recipe.ingredients.map((ing, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-teal-500 mt-1">•</span>
                    <span className="text-gray-700">
                      {ing.amount} {ing.unit} {ing.item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Steps */}
          <div className="mb-6">
            <h3 className="text-xl font-serif text-gray-900 mb-3">Instructions</h3>
            <div className="space-y-4">
              {recipe.steps.map((step, index) => (
                <div key={index} className="flex gap-4">
                  <div className="w-8 h-8 flex items-center justify-center bg-gradient-to-br from-teal-500 to-cyan-500 rounded-full text-white font-semibold flex-shrink-0">
                    {index + 1}
                  </div>
                  <p className="text-gray-700 pt-1">{step}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Notes */}
          {recipe.notes && (
            <div className="mb-6">
              <h3 className="text-xl font-serif text-gray-900 mb-3">Notes</h3>
              <div className="bg-amber-50 border-l-4 border-amber-400 rounded-lg p-4">
                <p className="text-gray-700">{recipe.notes}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-6 border-t-2 border-gray-100">
            <button
              onClick={onEdit}
              className="flex-1 bg-gradient-to-r from-teal-500 to-cyan-500 text-white py-3 rounded-xl font-medium hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2"
            >
              <Edit2 className="w-5 h-5" />
              Edit Recipe
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-6 py-3 bg-red-50 text-red-600 rounded-xl font-medium hover:bg-red-100 transition-colors flex items-center gap-2"
            >
              <Trash2 className="w-5 h-5" />
              Delete
            </button>
          </div>
        </div>

        {/* Delete Confirmation */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm rounded-2xl flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-6 max-w-sm">
              <h3 className="text-xl font-serif text-gray-900 mb-2">Delete Recipe?</h3>
              <p className="text-gray-600 mb-6">This action cannot be undone. The recipe will be removed from your collection and any meal plans.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    onDelete();
                    setShowDeleteConfirm(false);
                  }}
                  className="flex-1 bg-red-500 text-white py-2 rounded-lg font-medium hover:bg-red-600 transition-colors"
                >
                  Delete
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
