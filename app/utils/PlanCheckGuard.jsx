import { useEffect } from "react";
import { useNavigate } from "@remix-run/react";

const PlanCheckGuard = ({ children, existingPlan }) => {
    const navigate = useNavigate();

    useEffect(() => {
    
        if (!existingPlan) {
            navigate("/app/pricing", { newContext: true }); 
        }
    }, [existingPlan, navigate]);

    
    return existingPlan ? children : null;
};

export default PlanCheckGuard;
