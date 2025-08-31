// Helper function to extract search parameters from user message (enhanced)
function extractMaterialsParams(message) {
  const params = { limit: 10 };

  // Extract chemical formulas (improved pattern)
  const formulaMatch = message.match(/\b([A-Z][a-z]?\d*){1,5}\b/g);
  if (formulaMatch && formulaMatch.length > 0) {
    // Filter out common words that might match the pattern
    const validFormulas = formulaMatch.filter(
      (f) =>
        (f.length <= 10 &&
          ![
            "Si",
            "Ge",
            "As",
            "Ga",
            "Li",
            "Na",
            "Mg",
            "Al",
            "Ca",
            "Ti",
            "Fe",
            "Cu",
            "Zn",
          ].includes(f)) ||
        f.length > 2,
    );
    if (validFormulas.length > 0) {
      params.formula = validFormulas[0];
    }
  }

  // Extract elements (comprehensive list)
  const elementPattern =
    /\b(H|He|Li|Be|B|C|N|O|F|Ne|Na|Mg|Al|Si|P|S|Cl|Ar|K|Ca|Sc|Ti|V|Cr|Mn|Fe|Co|Ni|Cu|Zn|Ga|Ge|As|Se|Br|Kr|Rb|Sr|Y|Zr|Nb|Mo|Tc|Ru|Rh|Pd|Ag|Cd|In|Sn|Sb|Te|I|Xe|Cs|Ba|La|Ce|Pr|Nd|Pm|Sm|Eu|Gd|Tb|Dy|Ho|Er|Tm|Yb|Lu|Hf|Ta|W|Re|Os|Ir|Pt|Au|Hg|Tl|Pb|Bi|Po|At|Rn|Fr|Ra|Ac|Th|Pa|U|Np|Pu|Am|Cm|Bk|Cf|Es|Fm|Md|No|Lr|Rf|Db|Sg|Bh|Hs|Mt|Ds|Rg|Cn|Nh|Fl|Mc|Lv|Ts|Og)\b/gi;
  const elements = message.match(elementPattern);
  if (elements && elements.length > 0) {
    const uniqueElements = [
      ...new Set(
        elements.map(
          (el) => el.charAt(0).toUpperCase() + el.slice(1).toLowerCase(),
        ),
      ),
    ];
    params.elements = uniqueElements.slice(0, 5).join(","); // Limit to 5 elements
  }

  // Extract numerical properties with more patterns
  const bandGapPatterns = [
    /band[_\s]*gap[_\s]*(?:of|=|:|\~|around|about)?\s*([0-9.]+)\s*ev?/i,
    /([0-9.]+)\s*ev?\s*band[_\s]*gap/i,
    /gap[_\s]*(?:of|=|:|\~|around|about)?\s*([0-9.]+)\s*ev?/i,
  ];

  for (const pattern of bandGapPatterns) {
    const match = message.match(pattern);
    if (match) {
      params.band_gap = parseFloat(match[1]);
      break;
    }
  }

  // Extract density patterns
  const densityPatterns = [
    /density[_\s]*(?:of|=|:|\~|around|about)?\s*([0-9.]+)/i,
    /([0-9.]+)\s*g\/cm[³3]/i,
  ];

  for (const pattern of densityPatterns) {
    const match = message.match(pattern);
    if (match) {
      params.density = parseFloat(match[1]);
      break;
    }
  }

  // Extract formation energy
  const formationEnergyMatch = message.match(
    /formation[_\s]*energy[_\s]*(?:of|=|:|\~|around|about)?\s*([+-]?[0-9.]+)/i,
  );
  if (formationEnergyMatch) {
    params.formation_energy = parseFloat(formationEnergyMatch[1]);
  }

  // Extract crystal systems
  const crystalSystemMatch = message.match(
    /\b(cubic|tetragonal|orthorhombic|hexagonal|trigonal|monoclinic|triclinic)\b/i,
  );
  if (crystalSystemMatch) {
    params.crystal_system = crystalSystemMatch[1].toLowerCase();
  }

  return params;
}

// Check if query is materials-related
function isMaterialsRelated(message) {
  const materialsKeywords =
    /(material|crystal|structure|element|compound|alloy|semiconductor|conductor|insulator|band gap|formation energy|density|lattice|silicon|germanium|gaas|gallium|arsenide|lithium|battery|solar|electronic|properties|stability|synthesis|phase|thermodynamic|magnetic|optical|mechanical)/i;

  return (
    materialsKeywords.test(message) ||
    message.match(/\b([A-Z][a-z]?\d*)+\b/) || // Chemical formulas
    message.match(/\bmp-\d+\b/i) // Material IDs
  );
}

export { extractMaterialsParams, isMaterialsRelated };
